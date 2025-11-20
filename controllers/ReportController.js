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

    scrapList: async (req, res) => {
        
        try {
            const { fromDate, toDate, itemNo, defectName, docNo, empNo } = req.body;
            const startDate = new Date(fromDate);
            startDate.setHours(0, 0, 0, 0);
            startDate.setTime(startDate.getTime() + (7 * 60 * 60 * 1000));
    
            const endDate = new Date(toDate);
            endDate.setHours(23, 59, 59, 999);
            endDate.setTime(endDate.getTime() + (7 * 60 * 60 * 1000));
    
            let allRows = [];
            const batchSize = 500;
            let hasMore = true;
            let skip = 0;
    
            while (hasMore) {
                const batch = await prisma.billScrap.findMany({
                    take: batchSize,
                    skip: skip,
                    where: {
                        createDate: {
                            gte: startDate,
                            lte: endDate
                        },
                        status: "use",
                        ...(docNo && {
                            docNo: {
                                contains: docNo
                            }
                        }),
                        ...(empNo && {
                            User: {
                                empNo: {
                                    contains: empNo
                                }
                            }
                        }),
                        BillScrapDetails: {
                            some: {
                                AND: [
                                    { status: "use" },
                                    itemNo && {
                                        itemNo: {
                                            contains: itemNo
                                        }
                                    },
                                    defectName && {
                                        defectName: {
                                            contains: defectName
                                        }
                                    }
                                ].filter(Boolean)
                            }
                        }
                    },
                    select: {
                        docNo: true,
                        createDate: true,
                        User: {
                            select: {
                                empNo: true,
                                section: true
                            }
                        },
                        BillScrapDetails: {
                            where: {
                                status: "use",
                                ...(itemNo && {
                                    itemNo: {
                                        contains: itemNo
                                    }
                                }),
                                ...(defectName && {
                                    defectName: {
                                        contains: defectName
                                    }
                                })
                            },
                            select: {
                                id: true,
                                itemNo: true,
                                dieNo: true,
                                lotNo: true,
                                prcId: true,
                                defectName: true,
                                scrapQty: true,
                                Part: {
                                    select: {
                                        itemName: true
                                    }
                                },
                                Routing: {
                                    select: {
                                        prcName: true
                                    }
                                }
                            }
                        }
                    }
                });
    
                allRows = [...allRows, ...batch];
    
                if (batch.length < batchSize) {
                    hasMore = false;
                } else {
                    skip += batchSize;
                }
            }
    
            // Transform data with null checks
            const results = allRows.flatMap(billScrap =>
                billScrap.BillScrapDetails.map(detail => ({
                    id: detail.id,
                    createDate: billScrap.createDate,
                    docNo: billScrap.docNo,
                    itemNo: detail.itemNo || 'N/A',
                    itemName: detail.Part?.itemName || 'N/A',
                    dieNo: detail.dieNo || 'N/A',
                    lotNo: detail.lotNo || 'N/A',
                    process: detail.prcId || 0,
                    processName: detail.Routing?.prcName || 'N/A',
                    defect: detail.defectName || 'N/A',
                    quantity: detail.scrapQty || 0,
                    scrapBy: billScrap.User?.empNo || 'N/A',
                    section: billScrap.User?.section || 'N/A'
                }))
            );
    
            return res.json({
                results: results,
                debug: {
                    dateRange: { startDate, endDate },
                    recordCount: results.length,
                    rawRowCount: allRows.length,
                    batchesUsed: Math.ceil(allRows.length / batchSize)
                }
            });
    
        } catch (e) {
            console.error('Error:', e);
            return res.status(500).send({ error: e.message });
        }
    },

    downloadRPA: async (req, res) => {
        try {
            const { fromDate, toDate, itemNo, defectName, docNo, empNo } = req.body;

            // ตรวจสอบวันที่
            if (!fromDate || !toDate) {
                return res.status(400).send({
                    error: "Please provide both fromDate and toDate"
                });
            }

            const startDate = new Date(fromDate);
            const endDate = new Date(toDate);

            if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
                return res.status(400).send({
                    error: "Invalid date format. Please use YYYY-MM-DD format"
                });
            }

            startDate.setHours(0, 0, 0, 0);
            startDate.setTime(startDate.getTime() + (7 * 60 * 60 * 1000));
            endDate.setHours(23, 59, 59, 999);
            endDate.setTime(endDate.getTime() + (7 * 60 * 60 * 1000));

            // แบ่งการ query เป็น batches
            let allRows = [];
            const batchSize = 500;
            let hasMore = true;
            let skip = 0;

            while (hasMore) {
                const batch = await prisma.billScrap.findMany({
                    take: batchSize,
                    skip: skip,
                    where: {
                        createDate: {
                            gte: startDate,
                            lte: endDate
                        },
                        status: "use",
                        ...(docNo && {
                            docNo: {
                                contains: docNo
                            }
                        }),
                        ...(empNo && {
                            User: {
                                empNo: {
                                    contains: empNo
                                }
                            }
                        }),
                        BillScrapDetails: {
                            some: {
                                AND: [
                                    { status: "use" },
                                    itemNo && {
                                        itemNo: {
                                            contains: itemNo
                                        }
                                    },
                                    defectName && {
                                        defectName: {
                                            contains: defectName
                                        }
                                    }
                                ].filter(Boolean)
                            }
                        }
                    },
                    select: {
                        docNo: true,
                        createDate: true,
                        BillScrapDetails: {
                            where: {
                                status: "use",
                                ...(itemNo && {
                                    itemNo: {
                                        contains: itemNo
                                    }
                                }),
                                ...(defectName && {
                                    defectName: {
                                        contains: defectName
                                    }
                                })
                            },
                            select: {
                                itemNo: true,
                                defectNo: true,
                                defectName: true,
                                lotNo: true,
                                Routing: {
                                    select: {
                                        prcName: true
                                    }
                                },
                                Part: {
                                    select: {
                                        itemClass: true
                                    }
                                },
                                scrapQty: true
                            }
                        }
                    }
                });

                allRows = [...allRows, ...batch];

                if (batch.length < batchSize) {
                    hasMore = false;
                } else {
                    skip += batchSize;
                }
            }

            // แปลงข้อมูลสำหรับ Excel
            const excelData = allRows.flatMap(bill =>
                bill.BillScrapDetails.map(detail => ({
                    Part_No: detail.itemNo || '',
                    Defect_No: detail.defectNo || '',
                    Defect_Name: detail.defectName || '',
                    Doc_No: bill.docNo || '',
                    Create_Date: bill.createDate ? new Date(bill.createDate).toLocaleString('th-TH') : '',
                    Process_Name: detail.Routing?.prcName || '',
                    Qty: detail.scrapQty || 0,
                    Remark: `${detail.lotNo || ''}${detail.Part?.itemClass || ''}`
                }))
            );

            // // จัดการกับ Remark ที่ซ้ำกันใน Doc_No เดียวกัน
            // const docNoGroups = {};
            
            // // จัดกลุ่มข้อมูลตาม Doc_No
            // excelData.forEach(row => {
            //     if (!docNoGroups[row.Doc_No]) {
            //         docNoGroups[row.Doc_No] = [];
            //     }
            //     docNoGroups[row.Doc_No].push(row);
            // });
            
            // // ตรวจสอบและเพิ่มเลขต่อท้าย Remark ที่ซ้ำกัน
            // Object.values(docNoGroups).forEach(rows => {
            //     // ใช้ Map เก็บข้อมูล Remark เดิมและอ้างอิงไปยังข้อมูลแถว
            //     const remarkGroups = {};
                
            //     // จัดกลุ่ม rows ตาม Remark
            //     rows.forEach(row => {
            //         const originalRemark = row.Remark;
            //         if (!remarkGroups[originalRemark]) {
            //             remarkGroups[originalRemark] = [];
            //         }
            //         remarkGroups[originalRemark].push(row);
            //     });
                
            //     // เพิ่มเลขต่อท้ายสำหรับกลุ่มที่ซ้ำกัน
            //     Object.entries(remarkGroups).forEach(([originalRemark, rowGroup]) => {
            //         if (rowGroup.length > 1) {
            //             // มีการซ้ำกัน เพิ่มเลขต่อท้ายทุกรายการ เริ่มจาก -1
            //             rowGroup.forEach((row, index) => {
            //                 row.Remark = `${originalRemark}-${index + 1}`;
            //             });
            //         }
            //     });
            // });

            // สร้าง Workbook
            const workbook = new exceljs.Workbook();
            const worksheet = workbook.addWorksheet('ScrapData');

            // กำหนดหัวคอลัมน์
            worksheet.columns = [
                { header: 'Part_No', key: 'Part_No', width: 20 },
                { header: 'Defect_No', key: 'Defect_No', width: 15 },
                // { header: 'Defect_Name', key: 'Defect_Name', width: 30 },
                { header: 'Doc_No', key: 'Doc_No', width: 15 },
                // { header: 'Create_Date', key: 'Create_Date', width: 20 },
                { header: 'Process_Name', key: 'Process_Name', width: 20 },
                { header: 'Remark', key: 'Remark', width: 20 }, // เพิ่มคอลัมน์ Remark
                { header: 'Qty', key: 'Qty', width: 10 },
            ];

            // จัดรูปแบบหัวคอลัมน์
            worksheet.getRow(1).font = { bold: true };
            worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

            // เพิ่มข้อมูล
            excelData.forEach(row => {
                worksheet.addRow(row);
            });

            // จัดรูปแบบคอลัมน์ตัวเลข
            worksheet.getColumn('Qty').numFmt = '#,##0';
            worksheet.getColumn('Qty').alignment = { horizontal: 'right' };

            // ตั้งค่าการแสดงผลสำหรับ Remark
            worksheet.getColumn('Remark').alignment = { horizontal: 'left' };

            // สร้างชื่อไฟล์และส่ง response (คงเดิม)...
            const timestamp = new Date().toISOString().replace(/[-T:.Z]/g, '').slice(0, 14);
            const fileName = `ScrapData_${timestamp}.xlsx`;

            res.setHeader(
                'Content-Type',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            );
            res.setHeader(
                'Content-Disposition',
                'attachment; filename=' + fileName
            );

            await workbook.xlsx.write(res);
            res.end();

        } catch (e) {
            console.error('Error in downloadExcel:', e);
            return res.status(500).send({
                error: 'An error occurred while generating the Excel file',
                details: e.message
            });
        }
    },

    downloadExcel: async (req, res) => {
        try {
            const { fromDate, toDate, itemNo, defectName, docNo, empNo } = req.body;

            // Validate dates
            if (!fromDate || !toDate) {
                return res.status(400).send({
                    error: "Please provide both fromDate and toDate"
                });
            }

            const startDate = new Date(fromDate);
            const endDate = new Date(toDate);

            if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
                return res.status(400).send({
                    error: "Invalid date format. Please use YYYY-MM-DD format"
                });
            }

            startDate.setHours(0, 0, 0, 0);
            startDate.setTime(startDate.getTime() + (7 * 60 * 60 * 1000));
            endDate.setHours(23, 59, 59, 999);
            endDate.setTime(endDate.getTime() + (7 * 60 * 60 * 1000));

            // แบ่งการดึงข้อมูลเป็น batch
            let allRows = [];
            const batchSize = 500;
            let hasMore = true;
            let skip = 0;

            while (hasMore) {
                const batch = await prisma.billScrap.findMany({
                    take: batchSize,
                    skip: skip,
                    where: {
                        createDate: {
                            gte: startDate,
                            lte: endDate
                        },
                        status: "use",
                        ...(docNo && {
                            docNo: {
                                contains: docNo
                            }
                        }),
                        ...(empNo && {
                            User: {
                                empNo: {
                                    contains: empNo
                                }
                            }
                        }),
                        BillScrapDetails: {
                            some: {
                                AND: [
                                    { status: "use" },
                                    itemNo && {
                                        itemNo: {
                                            contains: itemNo
                                        }
                                    },
                                    defectName && {
                                        defectName: {
                                            contains: defectName
                                        }
                                    }
                                ].filter(Boolean)
                            }
                        }
                    },
                    select: {
                        docNo: true,
                        createDate: true,
                        User: {
                            select: {
                                empNo: true,
                                name: true,
                                section: true
                            }
                        },
                        BillScrapDetails: {
                            where: {
                                status: "use",
                                ...(itemNo && {
                                    itemNo: {
                                        contains: itemNo
                                    }
                                }),
                                ...(defectName && {
                                    defectName: {
                                        contains: defectName
                                    }
                                })
                            },
                            select: {
                                itemNo: true,
                                wosNo: true,
                                dieNo: true,
                                lotNo: true,
                                prcCode: true,
                                defectNo: true,
                                defectName: true,
                                scrapQty: true,
                                unit: true,
                                Part: {
                                    select: {
                                        itemName: true,
                                        customer: true,
                                        spec: true,
                                        itemClass: true
                                    }
                                },
                                Routing: {
                                    select: {
                                        prcName: true,
                                        prcCode: true,
                                        seqNo: true
                                    }
                                }
                            }
                        }
                    }
                });

                allRows = [...allRows, ...batch];

                if (batch.length < batchSize) {
                    hasMore = false;
                } else {
                    skip += batchSize;
                }
            }


            // Transform data for Excel
            const excelData = allRows.flatMap(bill =>
                bill.BillScrapDetails.map(detail => ({
                    // Document Info
                    Doc_No: bill.docNo || '',
                    Create_Date: bill.createDate ?
                        new Date(bill.createDate).toLocaleString('th-TH', {
                            timeZone: 'UTC',
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: false
                        }) : '',

                    // Part Info
                    Part_No: detail.itemNo || '',
                    Part_Name: detail.Part?.itemName || '',
                    Customer: detail.Part?.customer || '',
                    Spec: detail.Part?.spec || '',
                    Item_Class: detail.Part?.itemClass || '',

                    // Production Info
                    WOS_No: detail.wosNo || '',
                    Die_No: detail.dieNo || '',
                    Lot_No: detail.lotNo || '',

                    // Process Info
                    Process_Code: detail.Routing?.prcCode || '',
                    Process_Name: detail.Routing?.prcName || '',
                    Process_Seq: detail.Routing?.seqNo || '',

                    // Defect Info
                    Defect_No: detail.defectNo || '',
                    Defect_Name: detail.defectName || '',  // ใช้ defectName โดยตรง

                    // Quantity Info
                    Scrap_Qty: detail.scrapQty || 0,
                    Unit: detail.unit || '',

                    // User Info
                    Scrap_By: bill.User?.empNo || '',
                    User_Name: bill.User?.name || '',
                    Section: bill.User?.section || ''
                }))
            );

            // สร้าง Workbook
            const workbook = new exceljs.Workbook();
            const worksheet = workbook.addWorksheet('ScrapData');

            // Define columns (ลบ Defect_Remark ออกเพราะไม่มีข้อมูลแล้ว)
            worksheet.columns = [
                // Document Info
                { header: 'Document No', key: 'Doc_No', width: 15 },
                { header: 'Create Date', key: 'Create_Date', width: 20 },

                // Part Info
                { header: 'Part No', key: 'Part_No', width: 20 },
                { header: 'Part Name', key: 'Part_Name', width: 30 },
                { header: 'Customer', key: 'Customer', width: 20 },
                { header: 'Spec', key: 'Spec', width: 20 },
                { header: 'Item Class', key: 'Item_Class', width: 15 },

                // Production Info
                { header: 'WOS No', key: 'WOS_No', width: 15 },
                { header: 'Die No', key: 'Die_No', width: 15 },
                { header: 'Lot No', key: 'Lot_No', width: 15 },

                // Process Info
                { header: 'Process Code', key: 'Process_Code', width: 15 },
                { header: 'Process Name', key: 'Process_Name', width: 20 },
                { header: 'Process Seq', key: 'Process_Seq', width: 15 },

                // Defect Info
                { header: 'Defect No', key: 'Defect_No', width: 15 },
                { header: 'Defect Name', key: 'Defect_Name', width: 30 },

                // Quantity Info
                { header: 'Scrap Qty', key: 'Scrap_Qty', width: 12 },
                { header: 'Unit', key: 'Unit', width: 10 },

                // User Info
                { header: 'Scrap By', key: 'Scrap_By', width: 15 },
                { header: 'User Name', key: 'User_Name', width: 20 },
                { header: 'Section', key: 'Section', width: 15 }
            ];

            // Style และส่วนที่เหลือคงเดิม...

            worksheet.getRow(1).font = { bold: true };
            worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
            worksheet.getRow(1).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFE0E0E0' }
            };

            excelData.forEach(row => {
                const excelRow = worksheet.addRow(row);
                excelRow.alignment = { vertical: 'middle' };
                excelRow.getCell('Scrap_Qty').alignment = { horizontal: 'right' };
                excelRow.getCell('Scrap_Qty').numFmt = '#,##0';
            });

            worksheet.eachRow((row, rowNumber) => {
                row.eachCell((cell) => {
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });
            });

            const timestamp = new Date().toISOString().replace(/[-T:.Z]/g, '').slice(0, 14);
            const fileName = `ScrapReport_${timestamp}.xlsx`;

            res.setHeader(
                'Content-Type',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            );
            res.setHeader(
                'Content-Disposition',
                'attachment; filename=' + fileName
            );

            await workbook.xlsx.write(res);
            res.end();

        } catch (e) {
            console.error('Error in downloadExcel:', e);
            return res.status(500).send({
                error: 'An error occurred while generating the Excel file',
                details: e.message
            });
        }
    },
    getDashboardData: async (req, res) => {
        try {
            const { startDate, endDate, viewType } = req.body;
            const start = new Date(startDate);
            const end = new Date(endDate);

            // แก้ไขจาก startDate เป็น start
            start.setHours(0, 0, 0, 0);
            start.setTime(start.getTime() + (7 * 60 * 60 * 1000));

            // แก้ไขจาก endDate เป็น end
            end.setHours(23, 59, 59, 999);
            end.setTime(end.getTime() + (7 * 60 * 60 * 1000));

            const batchSize = 1000;
            let allBillScraps = [];
            let hasMore = true;
            let skip = 0;

            // ดึงข้อมูลแบบ batch
            while (hasMore) {
                const batch = await prisma.billScrap.findMany({
                    take: batchSize,
                    skip: skip,
                    where: {
                        status: 'use',
                        createDate: {
                            gte: start,
                            lte: end
                        }
                    },
                    select: {
                        createDate: true,
                        BillScrapDetails: {
                            where: {
                                status: 'use'
                            },
                            select: {
                                scrapQty: true,
                                defectName: true
                            }
                        }
                    }
                });

                allBillScraps = [...allBillScraps, ...batch];

                if (batch.length < batchSize) {
                    hasMore = false;
                } else {
                    skip += batchSize;
                }
            }

            // Process daily/monthly data
            const timeSeriesMap = new Map();
            let totalQty = 0;
            const defectMap = new Map();

            // ประมวลผลข้อมูลทั้งหมดในครั้งเดียว
            allBillScraps.forEach(bill => {
                // Process time series data
                const date = new Date(bill.createDate);
                let dateKey = viewType === 'monthly'
                    ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
                    : date.toISOString().split('T')[0];

                if (!timeSeriesMap.has(dateKey)) {
                    timeSeriesMap.set(dateKey, { date: dateKey, qty: 0 });
                }

                // Calculate quantities
                const scrapQty = bill.BillScrapDetails.reduce((sum, detail) =>
                    sum + (detail.scrapQty || 0), 0);
                timeSeriesMap.get(dateKey).qty += scrapQty;
                totalQty += scrapQty;

                // Process defects
                bill.BillScrapDetails.forEach(detail => {
                    const defectName = detail.defectName || 'Unknown';
                    defectMap.set(defectName,
                        (defectMap.get(defectName) || 0) + (detail.scrapQty || 0));
                });
            });

            // Get top defects
            const topDefects = Array.from(defectMap.entries())
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([name, qty]) => ({ name, qty }));

            // Format response
            const response = {
                summary: {
                    totalQty,
                    totalBills: allBillScraps.length,
                    totalDefects: allBillScraps.reduce((sum, bill) =>
                        sum + bill.BillScrapDetails.length, 0)
                },
                timeSeriesData: Array.from(timeSeriesMap.values())
                    .sort((a, b) => a.date.localeCompare(b.date)),
                topDefects
            };

            return res.json(response);

        } catch (error) {
            console.error('Dashboard Error:', error);
            return res.status(500).json({
                error: error.message,
                stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    },

    deleteScrap: async (req, res) => {
        try {
            await prisma.billScrapDetail.update({
                data: {
                    status: 'delete'
                }, where: {
                    id: parseInt(req.params.id)
                }
            })
            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },
    // inventoryList: async (req, res) => {
    //     try {
    //         const { wosNo, itemNo, itemName, prcName, location, empNo } = req.body;

    //         let allRows = [];
    //         const batchSize = 500;
    //         let hasMore = true;
    //         let skip = 0;

    //         while (hasMore) {
    //             const batch = await prisma.wosBox.findMany({
    //                 take: batchSize,
    //                 skip: skip,
    //                 where: {
    //                     AND: [
    //                         {
    //                             status: {
    //                                 in: ['active', 'hold']
    //                             }
    //                         },
    //                         // ค้นหาแบบ contains โดยไม่ใช้ mode: 'insensitive'
    //                         wosNo && {
    //                             wosNo: {
    //                                 contains: wosNo
    //                             }
    //                         },
    //                         itemNo && {
    //                             itemNo: {
    //                                 contains: itemNo
    //                             }
    //                         },
    //                         prcName && {
    //                             currentPrcName: {
    //                                 contains: prcName
    //                             }
    //                         },
    //                         location && {
    //                             currentLocation: {
    //                                 contains: location
    //                             }
    //                         },
    //                         itemName && {
    //                             part: {
    //                                 itemName: {
    //                                     contains: itemName
    //                                 }
    //                             }
    //                         }
    //                     ].filter(Boolean)
    //                 },
    //                 include: {
    //                     part: {
    //                         select: {
    //                             itemName: true,
    //                             customer: true,
    //                             spec: true
    //                         }
    //                     },
    //                     movements: {
    //                         where: empNo ? {
    //                             user: {
    //                                 empNo: {
    //                                     contains: empNo
    //                                 }
    //                             }
    //                         } : undefined,
    //                         orderBy: {
    //                             moveDate: 'desc'
    //                         },
    //                         take: 1,
    //                         include: {
    //                             user: {
    //                                 select: {
    //                                     empNo: true,
    //                                     name: true
    //                                 }
    //                             }
    //                         }
    //                     }
    //                 },
    //                 orderBy: [
    //                     { status: 'asc' },
    //                     { updateDate: 'desc' }
    //                 ]
    //             });

    //             allRows = [...allRows, ...batch];

    //             if (batch.length < batchSize) {
    //                 hasMore = false;
    //             } else {
    //                 skip += batchSize;
    //             }
    //         }

    //         // แปลงข้อมูลให้อยู่ในรูปแบบที่ต้องการ
    //         const results = allRows.map(item => ({
    //             lastUpdate: item.updateDate,
    //             wosNo: item.wosNo,
    //             itemNo: item.itemNo,
    //             itemName: item.part?.itemName || 'N/A',
    //             dieNo: item.dieNo,
    //             lotNo: item.lotNo,
    //             currentProcess: item.currentPrcName,
    //             currentLocation: item.currentLocation,
    //             quantity: item.quantity,
    //             status: item.status,
    //             lastMovedBy: item.movements[0] ? {
    //                 name: item.movements[0].user?.empNo || 'N/A',
    //                 date: item.movements[0].moveDate,
    //                 moveType: item.movements[0].type // เพิ่ม type การเคลื่อนย้าย
    //             } : null
    //         }));

    //         // ส่งผลลัพธ์กลับไป
    //         return res.json({
    //             results,
    //             debug: {
    //                 totalRecords: allRows.length,
    //                 batchesUsed: Math.ceil(allRows.length / batchSize),
    //                 filters: {
    //                     wosNo,
    //                     itemNo,
    //                     itemName,
    //                     prcName,
    //                     location,
    //                     empNo
    //                 }
    //             }
    //         });

    //     } catch (error) {
    //         console.error('Error in inventoryList:', error);
    //         return res.status(500).json({
    //             error: 'Internal server error',
    //             message: error.message,
    //             ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    //         });
    //     }
    // },
    inventoryList: async (req, res) => {
        try {
            const { wosNo, itemNo, itemName, prcName, location, empNo } = req.body;
    
            // ดึงข้อมูล 500 รายการล่าสุดทันที
            const latest500Rows = await prisma.wosBox.findMany({
                take: 500, // จำกัดจำนวนข้อมูลที่ดึงมาแค่ 500 รายการ
                where: {
                    AND: [
                        {
                            status: {
                                in: ['active', 'hold']
                            }
                        },
                        wosNo && {
                            wosNo: {
                                contains: wosNo
                            }
                        },
                        itemNo && {
                            itemNo: {
                                contains: itemNo
                            }
                        },
                        prcName && {
                            currentPrcName: {
                                contains: prcName
                            }
                        },
                        location && {
                            currentLocation: {
                                contains: location
                            }
                        },
                        itemName && {
                            part: {
                                itemName: {
                                    contains: itemName
                                }
                            }
                        }
                    ].filter(Boolean)
                },
                include: {
                    part: {
                        select: {
                            itemName: true,
                            customer: true,
                            spec: true
                        }
                    },
                    movements: {
                        where: empNo ? {
                            user: {
                                empNo: {
                                    contains: empNo
                                }
                            }
                        } : undefined,
                        orderBy: {
                            moveDate: 'desc'
                        },
                        take: 1,
                        include: {
                            user: {
                                select: {
                                    empNo: true,
                                    name: true
                                }
                            }
                        }
                    }
                },
                orderBy: [
                    { status: 'asc' },
                    { updateDate: 'desc' } // ล่าสุดจะอยู่บนสุด
                ]
            });
    
            // แปลงข้อมูลให้อยู่ในรูปแบบที่ต้องการ
            const results = latest500Rows.map(item => ({
                lastUpdate: item.updateDate,
                wosNo: item.wosNo,
                itemNo: item.itemNo,
                itemName: item.part?.itemName || 'N/A',
                dieNo: item.dieNo,
                lotNo: item.lotNo,
                currentProcess: item.currentPrcName,
                currentLocation: item.currentLocation,
                quantity: item.quantity,
                status: item.status,
                lastMovedBy: item.movements[0] ? {
                    name: item.movements[0].user?.empNo || 'N/A',
                    date: item.movements[0].moveDate,
                    moveType: item.movements[0].type
                } : null
            }));
    
            // ส่งผลลัพธ์กลับไป
            return res.json({
                results,
                debug: {
                    totalRecords: results.length, // จำนวนข้อมูลที่ส่งกลับไปคือ 500 หรือน้อยกว่า
                    filters: {
                        wosNo,
                        itemNo,
                        itemName,
                        prcName,
                        location,
                        empNo
                    }
                }
            });
    
        } catch (error) {
            console.error('Error in inventoryList:', error);
            return res.status(500).json({
                error: 'Internal server error',
                message: error.message,
                ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
            });
        }
    },
    downloadInventory: async (req, res) => {
        try {
            const { wosNo, itemNo, itemName, prcName, location, empNo } = req.body;

            // แบ่งการดึงข้อมูลเป็น batch
            let allRows = [];
            const batchSize = 500;
            let hasMore = true;
            let skip = 0;

            while (hasMore) {
                const batch = await prisma.wosBox.findMany({
                    take: batchSize,
                    skip: skip,
                    where: {
                        AND: [
                            {
                                status: {
                                    in: ['active', 'hold']
                                }
                            },
                            wosNo && {
                                wosNo: {
                                    contains: wosNo
                                }
                            },
                            itemNo && {
                                itemNo: {
                                    contains: itemNo
                                }
                            },
                            prcName && {
                                currentPrcName: {
                                    contains: prcName
                                }
                            },
                            location && {
                                currentLocation: {
                                    contains: location
                                }
                            },
                            itemName && {
                                part: {
                                    itemName: {
                                        contains: itemName
                                    }
                                }
                            }
                        ].filter(Boolean)
                    },
                    select: {
                        wosNo: true,
                        itemNo: true,
                        dieNo: true,
                        lotNo: true,
                        quantity: true,
                        status: true,
                        currentLocation: true,
                        currentPrcName: true,
                        currentMcNo: true,
                        createDate: true,
                        updateDate: true,
                        remarks: true,
                        part: {
                            select: {
                                itemName: true,
                                customer: true,
                                spec: true,
                                itemClass: true
                            }
                        },
                        movements: {
                            where: empNo ? {
                                user: {
                                    empNo: {
                                        contains: empNo
                                    }
                                }
                            } : undefined,
                            orderBy: {
                                moveDate: 'desc'
                            },
                            take: 1,
                            select: {
                                moveDate: true,
                                type: true,
                                user: {
                                    select: {
                                        empNo: true,
                                        name: true,
                                        section: true
                                    }
                                }
                            }
                        }
                    }
                });

                allRows = [...allRows, ...batch];

                if (batch.length < batchSize) {
                    hasMore = false;
                } else {
                    skip += batchSize;
                }
            }

            // Transform data for Excel
            const excelData = allRows.map(item => ({
                // WOS Info
                WOS_No: item.wosNo || '',
                Last_Update: item.updateDate ?
                    new Date(item.updateDate).toLocaleString('th-TH', {
                        timeZone: 'UTC',
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false
                    }) : '',

                // Part Info
                Item_No: item.itemNo || '',
                Item_Name: item.part?.itemName || '',
                Customer: item.part?.customer || '',
                Spec: item.part?.spec || '',
                Item_Class: item.part?.itemClass || '',

                // Production Info
                Die_No: item.dieNo || '',
                Lot_No: item.lotNo || '',
                Process: item.currentPrcName || '',
                Location: item.currentLocation || '',
                Machine: item.currentMcNo || '',
                Quantity: item.quantity || 0,
                Status: item.status?.toUpperCase() || '',

                // Movement Info
                Last_Move_By: item.movements[0]?.user?.empNo || '',
                User_Name: item.movements[0]?.user?.name || '',
                Section: item.movements[0]?.user?.section || '',
                Move_Type: item.movements[0]?.type || '',
                Move_Date: item.movements[0]?.moveDate ?
                    new Date(item.movements[0].moveDate).toLocaleString('th-TH', {
                        timeZone: 'UTC',
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false
                    }) : '',

                Remarks: item.remarks || ''
            }));

            // สร้าง Workbook
            const workbook = new exceljs.Workbook();
            const worksheet = workbook.addWorksheet('InventoryData');

            // Define columns
            worksheet.columns = [
                // WOS Info
                { header: 'WOS No', key: 'WOS_No', width: 15 },
                { header: 'Last Update', key: 'Last_Update', width: 20 },

                // Part Info
                { header: 'Item No', key: 'Item_No', width: 20 },
                { header: 'Item Name', key: 'Item_Name', width: 30 },
                { header: 'Customer', key: 'Customer', width: 20 },
                { header: 'Spec', key: 'Spec', width: 20 },
                { header: 'Item Class', key: 'Item_Class', width: 15 },

                // Production Info
                { header: 'Die No', key: 'Die_No', width: 15 },
                { header: 'Lot No', key: 'Lot_No', width: 15 },
                { header: 'Process', key: 'Process', width: 20 },
                { header: 'Location', key: 'Location', width: 15 },
                { header: 'Machine', key: 'Machine', width: 15 },
                { header: 'Quantity', key: 'Quantity', width: 12 },
                { header: 'Status', key: 'Status', width: 12 },

                // Movement Info
                { header: 'Last Move By', key: 'Last_Move_By', width: 15 },
                { header: 'User Name', key: 'User_Name', width: 20 },
                { header: 'Section', key: 'Section', width: 15 },
                { header: 'Move Type', key: 'Move_Type', width: 15 },
                { header: 'Move Date', key: 'Move_Date', width: 20 },

                { header: 'Remarks', key: 'Remarks', width: 30 }
            ];

            // จัดแต่ง Header
            worksheet.getRow(1).font = { bold: true };
            worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
            worksheet.getRow(1).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFE0E0E0' }
            };

            // เพิ่มข้อมูลและจัดแต่ง
            excelData.forEach(row => {
                const excelRow = worksheet.addRow(row);
                excelRow.alignment = { vertical: 'middle' };
                excelRow.getCell('Quantity').alignment = { horizontal: 'right' };
                excelRow.getCell('Quantity').numFmt = '#,##0';
            });

            // เพิ่มเส้นขอบ
            worksheet.eachRow((row, rowNumber) => {
                row.eachCell((cell) => {
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });
            });

            const timestamp = new Date().toISOString().replace(/[-T:.Z]/g, '').slice(0, 14);
            const fileName = `InventoryReport_${timestamp}.xlsx`;

            res.setHeader(
                'Content-Type',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            );
            res.setHeader(
                'Content-Disposition',
                'attachment; filename=' + fileName
            );

            await workbook.xlsx.write(res);
            res.end();

        } catch (e) {
            console.error('Error in downloadInventory:', e);
            return res.status(500).send({
                error: 'An error occurred while generating the Excel file',
                details: e.message
            });
        }
    },

    routingHistory: async (req, res) => {
        try {
            const { wosNo } = req.params;

            if (!wosNo) {
                return res.status(400).json({
                    error: 'WOS No is required'
                });
            }

            // ดึงข้อมูลการเคลื่อนย้ายทั้งหมดของ WOS นั้น
            const movements = await prisma.wosMovement.findMany({
                where: {
                    wosNo: wosNo
                },
                include: {
                    user: {
                        select: {
                            empNo: true,
                            name: true,
                            section: true
                        }
                    },
                    moveMachine: {
                        select: {
                            mcNo: true
                        }
                    },
                    wosBox: {
                        select: {
                            itemNo: true,
                            part: {
                                select: {
                                    itemName: true,
                                    customer: true
                                }
                            }
                        }
                    }
                },
                orderBy: {
                    moveDate: 'asc'
                }
            });

            // แปลงข้อมูล
            const results = movements.map(move => ({
                id: move.id,
                moveDate: move.moveDate,
                fromLocation: move.fromLocation,
                toLocation: move.toLocation,
                fromPrcName: move.fromPrcName,
                toPrcName: move.toPrcName,
                mcNo: move.mcNo || move.moveMachine?.mcNo || '-',
                type: move.type,
                quantity: move.quantity,
                user: {
                    empNo: move.user?.empNo,
                    name: move.user?.name,
                    section: move.user?.section
                },
                remarks: move.remarks,
                itemDetails: {
                    itemNo: move.wosBox?.itemNo,
                    itemName: move.wosBox?.part?.itemName,
                    customer: move.wosBox?.part?.customer
                }
            }));

            return res.json({
                results,
                summary: {
                    wosNo: wosNo,
                    totalMoves: results.length,
                    itemNo: results[0]?.itemDetails.itemNo,
                    itemName: results[0]?.itemDetails.itemName,
                    customer: results[0]?.itemDetails.customer,
                    firstMove: results[results.length - 1]?.moveDate,
                    lastMove: results[0]?.moveDate
                }
            });

        } catch (error) {
            console.error('Error in routingHistory:', error);
            return res.status(500).json({
                error: 'Failed to fetch routing history',
                message: error.message
            });
        }
    },
    // ReportController.js
    // machineOutput: async (req, res) => {
    //     try {
    //         const { startDate, endDate, mcNo } = req.body;

    //         // แปลงวันที่และเพิ่ม timezone
    //         const start = new Date(startDate);
    //         start.setHours(0, 0, 0, 0);
    //         start.setTime(start.getTime() + (7 * 60 * 60 * 1000));

    //         const end = new Date(endDate);
    //         end.setHours(23, 59, 59, 999);
    //         end.setTime(end.getTime() + (7 * 60 * 60 * 1000));

    //         // Query เงื่อนไข
    //         const whereCondition = {
    //             moveDate: {
    //                 gte: start,
    //                 lte: end
    //             },
    //             type: 'start', // เปลี่ยนเป็นนับเฉพาะ start
    //             ...(mcNo && {
    //                 mcNo: mcNo
    //             })
    //         };

    //         // ดึงข้อมูล Output แยกตามเครื่อง
    //         const outputs = await prisma.wosMovement.groupBy({
    //             by: ['mcNo', 'toPrcName'], // เพิ่ม group by process name
    //             where: whereCondition,
    //             _sum: {
    //                 quantity: true
    //             }
    //         });

    //         // ดึงข้อมูลเครื่องจักร
    //         const machines = await prisma.machine.findMany({
    //             where: {
    //                 status: 'use'
    //             },
    //             select: {
    //                 mcNo: true,
    //                 mcType: true
    //             },
    //             orderBy: {
    //                 mcNo: 'asc'
    //             }
    //         });

    //         // รวมข้อมูลและเพิ่มข้อมูล process
    //         const results = machines.map(machine => {
    //             const machineOutputs = outputs.filter(o => o.mcNo === machine.mcNo);
    //             return {
    //                 mcNo: machine.mcNo,
    //                 mcType: machine.mcType,
    //                 output: machineOutputs.reduce((sum, curr) => sum + curr._sum.quantity, 0),
    //                 processes: machineOutputs.map(o => ({
    //                     processName: o.toPrcName,
    //                     quantity: o._sum.quantity
    //                 }))
    //             };
    //         });

    //         return res.json({
    //             results,
    //             summary: {
    //                 totalOutput: results.reduce((sum, curr) => sum + curr.output, 0),
    //                 totalMachines: results.length,
    //                 period: {
    //                     start: start,
    //                     end: end
    //                 }
    //             }
    //         });

    //     } catch (error) {
    //         console.error('Error in machineOutput:', error);
    //         return res.status(500).json({
    //             error: 'Failed to fetch machine output',
    //             message: error.message
    //         });
    //     }
    // }
    machineOutput: async (req, res) => {
        try {
            const { startDate, endDate, mcNo } = req.body;
    
            // แปลงวันที่และเพิ่ม timezone
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);0
            start.setTime(start.getTime() + (7 * 60 * 60 * 1000));
    
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            end.setTime(end.getTime() + (7 * 60 * 60 * 1000));
    
            // ดึงข้อมูลเครื่องจักรที่ต้องการ (ไม่รวม 3 mcType ที่ไม่ต้องการ)
            const machines = await prisma.machine.findMany({
                where: {
                    status: 'use',
                    mcType: {
                        notIn: ['2NDPROCESS', 'SUPPLIER', 'OUTGOING']
                    }
                },
                select: {
                    mcNo: true,
                    mcType: true
                },
                orderBy: {
                    mcNo: 'asc'
                }
            });
    
            // สร้าง array ของ mcNo ที่ต้องการ
            const validMcNos = machines.map(m => m.mcNo);
    
            // Query เงื่อนไข
            const whereCondition = {
                moveDate: {
                    gte: start,
                    lte: end
                },
                type: 'start',
                mcNo: {
                    in: validMcNos  // ใช้เฉพาะ mcNo ที่อยู่ในรายการที่ต้องการ
                },
                ...(mcNo && {
                    mcNo: mcNo
                })
            };
    
            // ดึงข้อมูล Output แยกตามเครื่อง
            const outputs = await prisma.wosMovement.groupBy({
                by: ['mcNo', 'toPrcName'],
                where: whereCondition,
                _sum: {
                    quantity: true
                }
            });
    
            // รวมข้อมูล
            const results = machines.map(machine => {
                const machineOutputs = outputs.filter(o => o.mcNo === machine.mcNo);
                return {
                    mcNo: machine.mcNo,
                    mcType: machine.mcType,
                    output: machineOutputs.reduce((sum, curr) => sum + curr._sum.quantity, 0),
                    processes: machineOutputs.map(o => ({
                        processName: o.toPrcName,
                        quantity: o._sum.quantity
                    }))
                };
            }).filter(result => result.output > 0); // เอาเฉพาะเครื่องที่มี output
    
            return res.json({
                results,
                summary: {
                    totalOutput: results.reduce((sum, curr) => sum + curr.output, 0),
                    totalMachines: results.length,
                    period: {
                        start: start,
                        end: end
                    }
                }
            });
    
        } catch (error) {
            console.error('Error in machineOutput:', error);
            return res.status(500).json({
                error: 'Failed to fetch machine output',
                message: error.message
            });
        }
    }
}