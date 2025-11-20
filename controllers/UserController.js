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
    signin: async (req, res) => {

        try {
            const rows = await prisma.user.findFirst({
                select: {
                    id: true,
                    empNo: true,
                    level: true,
                    name: true
                },
                where: {
                    empNo: req.body.empNo,
                    password: req.body.password,
                    status: 'use'
                }
            })
            if (rows != null) {
                console.log(rows);

                const key = process.env.SECRET_KEY
                const token = jwt.sign(rows, key, { expiresIn: "30d" })

                return res.send({ token: token, ...rows })
            }
            return res.status(401).send({ message: 'unauthorized' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },


    signinRfid: async (req, res) => {

        try {
            const rows = await prisma.user.findFirst({
                select: {
                    id: true,
                    empNo: true,
                    level: true,
                    name: true
                },
                where: {
                    rfid: req.body.rfid,
                    status: 'use'
                }
            })
            if (rows != null) {
                console.log(rows);

                const key = process.env.SECRET_KEY
                const token = jwt.sign(rows, key, { expiresIn: "30d" })

                return res.send({ token: token, ...rows })
            }
            return res.status(401).send({ message: 'unauthorized' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },

    list: async (req, res) => {
        try {
            const rows = await prisma.user.findMany({
                select: {
                    id: true,
                    empNo: true,
                    name: true,
                    password: true,
                    rfid: true,
                    level: true,
                    section: true,
                    status: true
                }, where: {
                    status: 'use'
                }
            })
            return res.send({ results: rows })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    create: async (req, res) => {
        try {
            await prisma.user.create({
                data: {
                    name: req.body.name,
                    empNo: req.body.empNo,
                    password: req.body.password,
                    rfid: req.body.rfid ?? "",
                    level: req.body.level,
                    section: req.body.section,
                    status: 'use'
                }
            })
            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },
    update: async (req, res) => {
        try {
            await prisma.user.update({
                data: {
                    name: req.body.name,
                    empNo: req.body.empNo,
                    password: req.body.password,
                    rfid: req.body.rfid,
                    level: req.body.level,
                    section: req.body.section,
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
            await prisma.user.update({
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
                    const empNo = ws.getRow(i).getCell(1).value ?? "";
                    const name = ws.getRow(i).getCell(2).value ?? "";
                    const password = ws.getRow(i).getCell(3).value ?? "";
                    const rfid = String(ws.getRow(i).getCell(4).value ?? "");
                    const level = ws.getRow(i).getCell(5).value ?? "";
                    const section = ws.getRow(i).getCell(6).value ?? "";
                    const status = ws.getRow(i).getCell(7).value ?? "use";

                    // ตรวจสอบว่าไม่มีข้อมูลที่ว่างก่อนบันทึก
                    if (name != "" && empNo != "" && password != "" && rfid != "" && level != "" && section != "" && status != "") {

                        // ตรวจสอบว่า empNo มีในฐานข้อมูลหรือไม่
                        const existingUser = await prisma.user.findUnique({
                            where: { empNo: empNo }
                        });

                        if (existingUser) {
                            // ถ้า empNo มีอยู่แล้ว ทำการอัปเดตข้อมูลแทน
                            await prisma.user.update({
                                where: { empNo: empNo },
                                data: {
                                    name: name,
                                    password: password,
                                    rfid: rfid,
                                    level: level,
                                    section: section,
                                    status: status
                                },
                            });
                        } else {
                            // ถ้า empNo ยังไม่มี ทำการสร้างข้อมูลใหม่
                            await prisma.user.create({
                                data: {
                                    name: name,
                                    empNo: empNo,
                                    password: password,
                                    rfid: rfid,
                                    level: level,
                                    section: section,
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
            const rows = await prisma.user.findMany({
                select: {
                    // id: true,
                    empNo: true,
                    name: true,
                    password: true,
                    rfid: true,
                    level: true,
                    section: true,
                    status: true,
                }
            });

            // สร้าง Workbook และ Worksheet
            const workbook = new exceljs.Workbook();
            const worksheet = workbook.addWorksheet('UserData');

            // เพิ่มหัวคอลัมน์ใน Worksheet
            worksheet.columns = [
                // { header: 'ID', key: 'id', width: 10 },
                { header: 'Employee No', key: 'empNo', width: 15 },
                { header: 'Name', key: 'name', width: 30 },
                { header: 'Password', key: 'password', width: 20 },
                { header: 'RFID', key: 'rfid', width: 20 },
                { header: 'Level', key: 'level', width: 15 },
                { header: 'Section', key: 'section', width: 15 },
                { header: 'Status', key: 'status', width: 10 },
            ];


            // เพิ่มข้อมูลจากฐานข้อมูลลงใน Excel
            rows.forEach((row) => {
                worksheet.addRow(row);
            });


            // สร้าง timestamp ในรูปแบบ YYYYMMDDHHmmss
            const timestamp = new Date().toISOString().replace(/[-T:.Z]/g, '').slice(0, 14);
            const fileName = `UserList(${timestamp}).xlsx`;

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

    getLevelFromToken: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1]
            const decoded = jwt.verify(token, process.env.SECRET_KEY)
            const level = decoded.level

            return res.send({ level: level })
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },

    filterEmpNo: async (req, res) => {
        try {
            const rows = await prisma.user.findMany({
                select: {
                    id: true,
                    empNo: true,
                    name: true,
                    password: true,
                    rfid: true,
                    level: true,
                    section: true,
                    status: true
                },
                where: {
                    empNo: {
                        contains: req.body.empNo,  // ค้นหาแบบ partial match
                    }, // ค้นหาตาม empNo ที่ส่งมา
                    status: 'use' // เฉพาะที่มีสถานะ 'use'
                }
            });

            if (rows.length === 0) {
                return res.status(404).send({ message: 'No users found' });
            }

            return res.send({ results: rows });

        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    }

}