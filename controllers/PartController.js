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
            const rows = await prisma.part.findMany({
                select: {
                    id: true,
                    customer: true,
                    itemNo: true,
                    itemName: true,
                    spec: true,
                    itemClass: true
                }, where: {
                    status: 'use'
                }, orderBy: {
                    itemNo: 'asc'
                }
            })
            return res.send({ results: rows })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },


    create: async (req, res) => {
        try {
            await prisma.part.create({
                data: {
                    customer: req.body.customer,
                    itemNo: req.body.itemNo.toUpperCase(),
                    itemName: req.body.itemName,
                    spec: req.body.spec,
                    itemClass: req.body.itemClass,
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
            await prisma.part.update({
                data: {
                    customer: req.body.customer,
                    itemNo: req.body.itemNo.toUpperCase(),
                    itemName: req.body.itemName,
                    spec: req.body.spec,
                    itemClass: req.body.itemClass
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
            await prisma.part.update({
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

                for (let i = 2; i <= ws.rowCount; i++) {
                    const customer = String(ws.getRow(i).getCell(1).value ?? "");
                    const itemNo = String(ws.getRow(i).getCell(2).value ?? "".toUpperCase());
                    const itemName = ws.getRow(i).getCell(3).value ?? "";
                    const spec = ws.getRow(i).getCell(4).value ?? "";
                    const itemClass = ws.getRow(i).getCell(5).value ?? "";
                    const status = ws.getRow(i).getCell(6).value ?? "use";

                    // ตรวจสอบว่าไม่มีข้อมูลที่ว่างก่อนบันทึก
                    if (customer != "" && itemNo != "" && itemName != "" && itemClass != "" && status != "") {

                        // ตรวจสอบว่า มีในฐานข้อมูลหรือไม่
                        const existingUser = await prisma.part.findUnique({
                            where: { itemNo: itemNo }
                        });

                        if (existingUser) {
                            // ถ้า มีอยู่แล้ว ทำการอัปเดตข้อมูลแทน
                            await prisma.part.update({
                                where: { itemNo: itemNo },
                                data: {
                                    customer: customer,
                                    itemNo: itemNo,
                                    itemName: itemName,
                                    spec: spec,
                                    itemClass: itemClass,
                                    status: status
                                },
                            });
                        } else {
                            // ถ้า ยังไม่มี ทำการสร้างข้อมูลใหม่
                            await prisma.part.create({
                                data: {
                                    customer: customer,
                                    itemNo: itemNo,
                                    itemName: itemName,
                                    spec: spec,
                                    itemClass: itemClass,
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
            const rows = await prisma.part.findMany({
                select: {
                    // id: true,
                    customer: true,
                    itemNo: true,
                    itemName: true,
                    spec: true,
                    itemClass: true,
                    status: true
                }, orderBy: {
                    itemNo: 'asc'
                }
            })

            // สร้าง Workbook และ Worksheet
            const workbook = new exceljs.Workbook();
            const worksheet = workbook.addWorksheet('Data');

            // เพิ่มหัวคอลัมน์ใน Worksheet
            worksheet.columns = [
                // { header: 'ID', key: 'id', width: 10 },
                { header: 'Customer', key: 'customer', width: 20 },
                { header: 'Item No', key: 'itemNo', width: 30 },
                { header: 'Item Name', key: 'itemName', width: 30 },
                { header: 'Spec', key: 'spec', width: 30 },
                { header: 'item Class', key: 'itemClass', width: 10 },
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
    filterItemNo: async (req, res) => {
        try {
            const rows = await prisma.part.findMany({
                select: {
                    id: true,
                    customer: true,
                    itemNo: true,
                    itemName: true,
                    spec: true,
                    itemClass: true
                },
                where: {
                    itemNo: {
                        contains: req.body.itemNo,  // ค้นหาแบบ partial match
                    }, // ค้นหาตาม itemNo ที่ส่งมา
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