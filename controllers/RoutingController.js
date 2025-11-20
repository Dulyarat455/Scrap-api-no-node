const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const jwt = require('jsonwebtoken')
const dotenv = require('dotenv')
const express = require("express");
const app = express();
const fileUpload = require("express-fileupload");
const exceljs = require("exceljs");
const { equal } = require('assert');

app.use(fileUpload());
dotenv.config()

module.exports = {


    // list: async (req, res) => {
    //     try {
    //         const rows = await prisma.routing.findMany({
    //             where: {
    //                 status: 'use'
    //             }, orderBy: {
    //                 itemNo: 'asc'
    //             }
    //         })

    //         return res.send({ results: rows })
    //     }
    //     catch (e) {
    //         return res.status(500).send({ error: e.message })
    //     }
    // },

    list: async (req, res) => {
        try {
            const rows = await prisma.routing.findMany({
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
            const existingSeq = await prisma.routing.findFirst({
                where: {
                    itemNo: req.body.itemNo,
                    seqNo: req.body.seqNo,
                    status: 'use'  // ตรวจสอบเฉพาะ seqNo ที่สถานะ "use"
                }
            });

            if (existingSeq) {
                return res.status(400).send({ message: "Seq No already exists for this item number" });
            }

            await prisma.routing.create({
                data: {
                    itemNo: req.body.itemNo.toUpperCase(),
                    itemType: req.body.itemType,
                    seqNo: req.body.seqNo,
                    prcCode: req.body.prcCode,
                    prcName: req.body.prcName,
                    prcTimeM: req.body.prcTimeM,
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
            // const existingSeq = await prisma.routing.findFirst({
            //     where: {
            //         itemNo: req.body.itemNo,
            //         seqNo: req.body.seqNo,
            //         status: 'use'  // ตรวจสอบเฉพาะ seqNo ที่สถานะ "use"
            //     }
            // });

            // if (existingSeq) {
            //     return res.status(400).send({ message: "Seq No already exists for this item number" });
            // }

            await prisma.routing.update({
                data: {
                    itemNo: req.body.itemNo.toUpperCase(),
                    itemType: req.body.itemType,
                    seqNo: req.body.seqNo,
                    prcCode: req.body.prcCode,
                    prcName: req.body.prcName,
                    prcTimeM: req.body.prcTimeM,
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
            await prisma.routing.update({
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

    downloadExcel: async (req, res) => {
        try {
            // const rows = await prisma.routing.findMany({
            //     select: {
            //         itemNo: true,
            //         itemType: true,
            //         seqNo: true,
            //         prcCode: true,
            //         prcName: true,
            //         prcTimeM: true,
            //         status: true
            //     }, where: {
            //         status: 'use'
            //     }
            //     , orderBy: {
            //         itemNo: 'asc'
            //     }
            // })

            const rows = await prisma.routing.findMany({
                select: {
                    itemNo: true,
                    itemType: true,
                    seqNo: true,
                    prcCode: true,
                    prcName: true,
                    prcTimeM: true,
                    status: true
                },
                where: {
                    status: 'use', // routing status 'use'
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
                { header: 'Item No', key: 'itemNo', width: 20 },
                { header: 'Item Type', key: 'itemType', width: 10 },
                { header: 'Sequence No', key: 'seqNo', width: 10 },
                { header: 'Process code', key: 'prcCode', width: 15 },
                { header: 'Process Name', key: 'prcName', width: 20 },
                { header: 'Process Time(min)', key: 'prcTimeM', width: 15 },
                { header: 'Status', key: 'status', width: 10 },
            ];


            // เพิ่มข้อมูลจากฐานข้อมูลลงใน Excel
            rows.forEach((row) => {
                worksheet.addRow(row);
            });


            // สร้าง timestamp ในรูปแบบ YYYYMMDDHHmmss
            const timestamp = new Date().toISOString().replace(/[-T:.Z]/g, '').slice(0, 14);
            const fileName = `RoutingList(${timestamp}).xlsx`;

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

    // uploadFormExcel: async (req, res) => {
    //     try {
    //         // ตรวจสอบว่า req.files มีไฟล์ที่ถูกอัปโหลดหรือไม่
    //         if (!req.files || !req.files.fileExcel) {
    //             return res.status(400).send({ error: 'No files were uploaded.' });
    //         }

    //         const fileExcel = req.files.fileExcel;

    //         // ย้ายไฟล์ไปยังโฟลเดอร์ uploads
    //         fileExcel.mv("./uploads/" + fileExcel.name, async (err) => {
    //             if (err) throw err;

    //             // อ่านไฟล์และบันทึกลงฐานข้อมูล
    //             const workbook = new exceljs.Workbook();
    //             await workbook.xlsx.readFile("./uploads/" + fileExcel.name);
    //             const ws = workbook.getWorksheet(1);

    //             for (let i = 2; i <= ws.rowCount; i++) {
    //                 const itemNo = String(ws.getRow(i).getCell(1).value ?? "");
    //                 const itemType = String(ws.getRow(i).getCell(2).value ?? "");
    //                 const seqNo = parseInt(ws.getRow(i).getCell(3).value ?? "0", 10); // รับค่าเป็น Int เลขฐาน 10
    //                 const prcCode = String(ws.getRow(i).getCell(4).value ?? "");
    //                 const prcName = String(ws.getRow(i).getCell(5).value ?? "");
    //                 const prcTimeM = parseFloat(ws.getRow(i).getCell(6).value ?? "0"); // รับค่าทศนิยม
    //                 const status = String(ws.getRow(i).getCell(7).value ?? "");

    //                 // ตรวจสอบว่าไม่มีข้อมูลที่ว่างก่อนบันทึก
    //                 if (itemNo !== "" && itemType !== "" && seqNo !== "" && prcCode !== "" && prcName !== "" && prcTimeM !== "") {
    //                     // ตรวจสอบว่ามีข้อมูลอยู่ในฐานข้อมูลหรือไม่
    //                     const existingSeq = await prisma.routing.findFirst({
    //                         where: {
    //                             itemNo: itemNo,
    //                             seqNo: seqNo,
    //                             status: 'use'  // ตรวจสอบเฉพาะ seqNo ที่สถานะ "use"
    //                         }
    //                     });

    //                     // หากมีข้อมูลอยู่แล้วให้ทำการอัปเดต
    //                     if (existingSeq) {
    //                         await prisma.routing.update({
    //                             where: {
    //                                 id: existingSeq.id,  // ใช้ id เป็นตัวระบุในการอัปเดต
    //                             },
    //                             data: {
    //                                 itemNo: itemNo,
    //                                 itemType: itemType,
    //                                 seqNo: seqNo,
    //                                 prcCode: prcCode,
    //                                 prcName: prcName,
    //                                 prcTimeM: prcTimeM,
    //                                 status: status
    //                             },
    //                         });
    //                     } else {
    //                         // หากไม่มีข้อมูลให้สร้างใหม่
    //                         await prisma.routing.create({
    //                             data: {
    //                                 itemNo: itemNo,
    //                                 itemType: itemType,
    //                                 seqNo: seqNo,
    //                                 prcCode: prcCode,
    //                                 prcName: prcName,
    //                                 prcTimeM: prcTimeM,
    //                                 status: 'use'
    //                             },
    //                         });
    //                     }
    //                 }
    //             }

    //             // ลบไฟล์หลังจากประมวลผลเสร็จ
    //             const fs = require("fs");
    //             fs.unlink("./uploads/" + fileExcel.name, (err) => {
    //                 if (err) {
    //                     console.error("Failed to delete file:", err);
    //                 }
    //             });

    //             res.send({ message: "success" });
    //         });
    //     } catch (e) {
    //         console.error("Error processing file:", e.message);
    //         res.status(500).send({ error: e.message });
    //     }
    // },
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
                    const itemType = String(ws.getRow(i).getCell(2).value ?? "");
                    const seqNo = parseInt(ws.getRow(i).getCell(3).value ?? "0", 10); // รับค่าเป็น Int เลขฐาน 10
                    const prcCode = String(ws.getRow(i).getCell(4).value ?? "");
                    const prcName = String(ws.getRow(i).getCell(5).value ?? "");
                    const prcTimeM = parseFloat(ws.getRow(i).getCell(6).value ?? "0"); // รับค่าทศนิยม
                    const status = String(ws.getRow(i).getCell(7).value ?? "use");

                    // ตรวจสอบว่าไม่มีข้อมูลที่ว่างก่อนบันทึก
                    if (itemNo !== "" && itemType !== "" && seqNo !== "" && prcCode !== "" && prcName !== "" && prcTimeM !== "") {
                        // ตรวจสอบว่า itemNo อยู่ใน Model Part หรือไม่
                        const partExists = await prisma.part.findUnique({
                            where: {
                                itemNo: itemNo // ส่งเป็น string แทนการใช้ equals
                            }
                        });

                        if (!partExists) {
                            return res.status(400).send({ error: `itemNo ${itemNo} ไม่มีอยู่ใน Model Part` });
                        }

                        // ตรวจสอบว่ามีข้อมูลอยู่ในฐานข้อมูลหรือไม่
                        const existingSeq = await prisma.routing.findFirst({
                            where: {
                                itemNo: itemNo,
                                seqNo: seqNo,
                                status: 'use'  // ตรวจสอบเฉพาะ seqNo ที่สถานะ "use"
                            }
                        });

                        // หากมีข้อมูลอยู่แล้วให้ทำการอัปเดต
                        if (existingSeq) {
                            await prisma.routing.update({
                                where: {
                                    id: existingSeq.id,  // ใช้ id เป็นตัวระบุในการอัปเดต
                                },
                                data: {
                                    itemNo: itemNo,
                                    itemType: itemType,
                                    seqNo: seqNo,
                                    prcCode: prcCode,
                                    prcName: prcName,
                                    prcTimeM: prcTimeM,
                                    status: status
                                },
                            });
                        } else {
                            // หากไม่มีข้อมูลให้สร้างใหม่
                            await prisma.routing.create({
                                data: {
                                    itemNo: itemNo,
                                    itemType: itemType,
                                    seqNo: seqNo,
                                    prcCode: prcCode,
                                    prcName: prcName,
                                    prcTimeM: prcTimeM,
                                    status: 'use'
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

    filterItemNo: async (req, res) => {
        try {
            const rows = await prisma.routing.findMany({
                where: {
                    itemNo: {
                        contains: req.body.itemNo,  // ค้นหาแบบ partial match
                    },
                    status: 'use',  // เฉพาะที่มี status เป็น 'use'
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
    },

    filterRoutingItemNo: async (req, res) => {
        try {
            const rows = await prisma.routing.findMany({
                where: {
                    itemNo: req.body.itemNo,
                    status: 'use',  // เฉพาะที่มี status เป็น 'use'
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