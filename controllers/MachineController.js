const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const jwt = require('jsonwebtoken')
const dotenv = require('dotenv')
const express = require("express");
const app = express();
const fileUpload = require("express-fileupload");
const exceljs = require("exceljs");

app.use(fileUpload());
dotenv.config()

module.exports = {
    list: async (req, res) => {
        try {
            const rows = await prisma.machine.findMany({
                select: {
                    id: true,
                    mcNo: true,
                    mcType: true
                }, where: {
                    status: 'use'
                }, orderBy: {
                    mcNo: 'asc'
                }
            })
            return res.send({ results: rows })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    create: async (req, res) => {
        try {
            await prisma.machine.create({
                data: {
                    mcNo: req.body.mcNo.toUpperCase(),
                    mcType: req.body.mcType,
                    status: 'use'
                }
            })
            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    update: async (req, res) => {
        try {
            await prisma.machine.update({
                data: {
                    mcNo: req.body.mcNo.toUpperCase(),
                    mcType: req.body.mcType,
                },
                where: {
                    id: req.body.id,
                },
            });
            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },
    remove: async (req, res) => {
        try {
            await prisma.machine.update({
                data: {
                    status: "delete",
                },
                where: {
                    id: parseInt(req.params.id),
                },
            });

            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },
    uploadFormExcel: async (req, res) => {
        try {
            // ตรวจสอบว่า req.files มีไฟล์ที่ถูกอัปโหลดหรือไม่
            if (!req.files || !req.files.fileExcel) {
                return res.status(400).send({ error: 'No files were uploaded.' });
            }

            const fileExcel = req.files.fileExcel;

            // ย้ายไฟล์ไปยังโฟลเดอร์ uploads
            fileExcel.mv("./uploads/" + fileExcel.name, async (err) => {
                if (err) throw err;

                // อ่านไฟล์และบันทึกลงฐานข้อมูล
                const workbook = new exceljs.Workbook();
                await workbook.xlsx.readFile("./uploads/" + fileExcel.name);

                const ws = workbook.getWorksheet(1);
                // เลือกข้อมูลเรียงตาม Column ใน Excel
                for (let i = 2; i <= ws.rowCount; i++) {
                    const mcNo = String(ws.getRow(i).getCell(1).value ?? "".toUpperCase());
                    const mcType = ws.getRow(i).getCell(2).value ?? "";
                    const status = ws.getRow(i).getCell(3).value ?? "use";

                    // ตรวจสอบว่าไม่มีข้อมูลที่ว่างก่อนบันทึก
                    if (mcNo != "" && mcType != "") {

                        // ตรวจสอบว่า มีในฐานข้อมูลหรือไม่
                        const existingUser = await prisma.machine.findUnique({
                            where: { mcNo: mcNo }
                        });
                        // console.log(existingUser);

                        if (existingUser) {
                            // ถ้า มีอยู่แล้ว ทำการอัปเดตข้อมูลแทน
                            await prisma.machine.update({
                                where: { mcNo: mcNo },
                                data: {
                                    mcNo: mcNo,
                                    mcType: mcType,
                                    status: status
                                },
                            });
                        } else {
                            // ถ้า ยังไม่มี ทำการสร้างข้อมูลใหม่
                            await prisma.machine.create({
                                data: {
                                    mcNo: mcNo,
                                    mcType: mcType,
                                    status: status
                                },
                            });
                        }
                    }
                }

                // ลบไฟล์หลังจากประมวลผลเสร็จ
                const fs = require("fs");
                await fs.unlinkSync("./uploads/" + fileExcel.name);

                res.send({ message: "success" });
            });
        } catch (e) {
            res.status(500).send({ error: e.message });
        }
    },
    downloadExcel: async (req, res) => {
        try {
            const rows = await prisma.machine.findMany({
                select: {
                    // id: true,
                    mcNo: true,
                    mcType: true,
                    status: true
                }, orderBy: {
                    mcNo: 'asc'
                }
            })

            // สร้าง Workbook และ Worksheet
            const workbook = new exceljs.Workbook();
            const worksheet = workbook.addWorksheet('Data');

            // เพิ่มหัวคอลัมน์ใน Worksheet
            worksheet.columns = [
                // { header: 'ID', key: 'id', width: 10 },
                { header: 'Machine/Area', key: 'mcNo', width: 20 },
                { header: 'Type', key: 'mcType', width: 30 },
                { header: 'Status', key: 'status', width: 10 },
            ];


            // เพิ่มข้อมูลจากฐานข้อมูลลงใน Excel
            rows.forEach((row) => {
                worksheet.addRow(row);
            });


            // สร้าง timestamp ในรูปแบบ YYYYMMDDHHmmss
            const timestamp = new Date().toISOString().replace(/[-T:.Z]/g, '').slice(0, 14);
            const fileName = `PartList(${timestamp}).xlsx`;

            // ตั้งค่าการดาวน์โหลดไฟล์ Excel
            res.setHeader(
                'Content-Type',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            );
            res.setHeader(
                'Content-Disposition',
                'attachment; filename=' + fileName
            );

            // ส่งไฟล์ Excel ให้ผู้ใช้ดาวน์โหลด
            await workbook.xlsx.write(res);
            res.end();

        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },
    filterMcNo: async (req, res) => {
        try {
            const rows = await prisma.machine.findMany({
                select: {
                    id: true,
                    mcNo: true,
                    mcType: true
                },
                where: {
                    mcNo: {
                        contains: req.body.mcNo,  // ค้นหาแบบ partial match
                    }, // ค้นหาตาม ที่ส่งมา
                    status: 'use' // เฉพาะที่มีสถานะ 'use'
                },
            });

            if (rows.length === 0) {
                return res.status(404).send({ message: 'No Item No found' });
            }

            return res.send({ results: rows });

        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    }
}
