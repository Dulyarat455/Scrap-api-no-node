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
            const rows = await prisma.die.findMany({
                where: {
                    status: 'use',  // เฉพาะ Die ที่มี status เป็น 'use'
                    part: {
                        status: 'use'  // เฉพาะ Part ที่มี status เป็น 'use'
                    }
                },
                include: {
                    part: {
                        select: {
                            status: true  // ดึงเฉพาะ status ของ Part มา
                        }
                    }
                },
                orderBy: {
                    itemNo: 'asc'
                }
            });
            return res.send({ results: rows })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },

    create: async (req, res) => {
        try {
            const existingDie = await prisma.die.findFirst({
                where: {
                    itemNo: req.body.itemNo,
                    dieNo: req.body.dieNo,
                    status: 'use'  // ตรวจสอบเฉพาะ dieNo ที่สถานะ "use"
                }
            });

            if (existingDie) {
                return res.status(400).send({ message: "Die number already exists for this item number" });
            }

            await prisma.die.create({
                data: {
                    itemNo: req.body.itemNo.toUpperCase(),
                    dieNo: req.body.dieNo,
                    status: 'use'
                }
            });

            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },

    update: async (req, res) => {
        try {
            const existingDie = await prisma.die.findFirst({
                where: {
                    itemNo: req.body.itemNo,
                    dieNo: req.body.dieNo,
                    status: 'use'  // ตรวจสอบเฉพาะ dieNo ที่สถานะ "use"
                }
            });

            if (existingDie) {
                return res.status(400).send({ message: "Die number already exists for this item number" });
            }

            await prisma.die.update({
                data: {
                    itemNo: req.body.itemNo.toUpperCase(),
                    dieNo: req.body.dieNo,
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
            await prisma.die.update({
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
                    const itemNo = String(ws.getRow(i).getCell(1).value ?? "").toUpperCase();
                    const dieNo = String(ws.getRow(i).getCell(2).value ?? "");
                    const status = String(ws.getRow(i).getCell(3).value ?? "use");

                    // ตรวจสอบว่าไม่มีข้อมูลที่ว่างก่อนบันทึก
                    if (dieNo !== "" && itemNo !== "" && status !== "") {
                        // ตรวจสอบว่ามีข้อมูลอยู่ในฐานข้อมูลหรือไม่
                        const existingDie = await prisma.die.findFirst({
                            where: {
                                itemNo: itemNo,
                                dieNo: dieNo,
                            }
                        });

                        // หากมีข้อมูลอยู่แล้วให้ทำการอัปเดต
                        if (existingDie) {
                            await prisma.die.update({
                                where: {
                                    id: existingDie.id,  // ใช้ id เป็นตัวระบุในการอัปเดต
                                },
                                data: {
                                    status: status  // อัปเดตเฉพาะสถานะหรือตามค่าที่ต้องการ
                                },
                            });
                        } else {
                            // หากไม่มีข้อมูลให้สร้างใหม่
                            await prisma.die.create({
                                data: {
                                    dieNo: dieNo,
                                    itemNo: itemNo,
                                    status: status
                                },
                            });
                        }
                    }
                }

                // ลบไฟล์หลังจากประมวลผลเสร็จ
                const fs = require("fs");
                fs.unlink("./uploads/" + fileExcel.name, (err) => {
                    if (err) {
                        console.error("Failed to delete file:", err);
                    }
                });

                res.send({ message: "success" });
            });
        } catch (e) {
            console.error("Error processing file:", e.message);
            res.status(500).send({ error: e.message });
        }
    },
    downloadExcel: async (req, res) => {
        try {
            // const rows = await prisma.die.findMany({
            //     select: {
            //         // id: true,
            //         itemNo: true,
            //         dieNo: true,
            //         status: true
            //     }, orderBy: {
            //         itemNo: 'asc'
            //     }
            // })
            const rows = await prisma.die.findMany({
                select: {
                    itemNo: true,
                    dieNo: true,
                    status: true
                },
                where: {
                    status: 'use', // die status 'use'
                    part: {
                        status: 'use' // part status 'use'
                    }
                },
                orderBy: {
                    itemNo: 'asc'
                }
            });

            // สร้าง Workbook และ Worksheet
            const workbook = new exceljs.Workbook();
            const worksheet = workbook.addWorksheet('Data');

            // เพิ่มหัวคอลัมน์ใน Worksheet
            worksheet.columns = [
                // { header: 'ID', key: 'id', width: 10 },
                { header: 'Item No', key: 'itemNo', width: 30 },
                { header: 'Die No', key: 'dieNo', width: 20 },
                { header: 'Status', key: 'status', width: 10 },
            ];


            // เพิ่มข้อมูลจากฐานข้อมูลลงใน Excel
            rows.forEach((row) => {
                worksheet.addRow(row);
            });


            // สร้าง timestamp ในรูปแบบ YYYYMMDDHHmmss
            const timestamp = new Date().toISOString().replace(/[-T:.Z]/g, '').slice(0, 14);
            const fileName = `DieList(${timestamp}).xlsx`;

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
            const rows = await prisma.die.findMany({
                where: {
                    itemNo: {
                        contains: req.body.itemNo,  // ค้นหาแบบ partial match
                    },
                    status: 'use',  // เฉพาะ Die ที่มี status เป็น 'use'
                    part: {
                        status: 'use'  // เฉพาะ Part ที่มี status เป็น 'use'
                    }
                },
                include: {
                    part: {
                        select: {
                            status: true  // ดึงเฉพาะ status ของ Part มา
                        }
                    }
                },
                orderBy: {
                    itemNo: 'asc'
                }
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