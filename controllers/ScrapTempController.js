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

    // list: async (req, res) => {
    //     try {
    //         const rows = await prisma.scrapTemp.findMany({
    //             select: {
    //                 id: true,
    //                 itemNo: true,
    //                 wosNo: true,
    //                 dieNo: true,
    //                 prcCode: true,
    //                 userId: true
    //             }, where: { 
    //                 userId: req.body.userId,
    //             }
    //         })
    //         return res.send({ results: rows })
    //     } catch (e) {
    //         return res.status(500).send({ error: e.message })
    //     }
    // },

    list: async (req, res) => {
        // console.log(req.body.userId);

        try {
            const row = await prisma.scrapTemp.findFirst({
                select: {
                    id: true, // เลือกเฉพาะ id
                },
                where: {
                    userId: req.body.userId,
                },
            });

            // ตรวจสอบว่า row ไม่เป็น null
            if (row) {
                return res.send({ result: row.id }); // ส่งกลับเฉพาะ id
            } else {
                return res.send({ result: null }); // ถ้าไม่พบ ให้ส่ง null
            }
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },

    create: async (req, res) => {
        try {
            await prisma.scrapTemp.create({
                data: {
                    itemNo: req.body.itemNo.toUpperCase(),
                    wosNo: req.body.wosNo,
                    dieNo: req.body.dieNo,
                    lotNo: req.body.lotNo,
                    prcId: parseInt(req.body.prcId),
                    userId: req.body.userId
                }
            })
            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }

        // const oldData = await prisma.scrapTemp.findFirst({
        //     where: {
        //         userId: req.body.userId,
        //     },
        // });

        // if (oldData == null) {
        //     try {
        //         await prisma.scrapTemp.create({
        //             data: {
        //                 itemNo: req.body.itemNo.toUpperCase(),
        //                 wosNo: req.body.wosNo,
        //                 dieNo: req.body.dieNo,
        //                 lotNo: req.body.lotNo,
        //                 prcCode: req.body.prcCode,
        //                 userId: req.body.userId
        //             }
        //         })
        //         return res.send({ message: "success" });
        //     } catch (e) {
        //         return res.status(500).send({ error: e.message })
        //     }
        // } else {
        //     try {
        //         await prisma.scrapTemp.updateMany({
        //             data: {
        //                 itemNo: req.body.itemNo.toUpperCase(),
        //                 wosNo: req.body.wosNo,
        //                 dieNo: req.body.dieNo,
        //                 lotNo: req.body.lotNo,
        //                 prcCode: req.body.prcCode,
        //             },
        //             where: {
        //                 userId: req.body.userId
        //             },
        //         });
        //         return res.send({ message: "success" });
        //     } catch (e) {
        //         return res.status(500).send({ error: e.message });
        //     }
        // }
    },

    update: async (req, res) => {
        try {
            await prisma.scrapTemp.update({
                data: {
                    itemNo: req.body.itemNo.toUpperCase(),
                    wosNo: req.body.wosNo,
                    dieNo: req.body.dieNo,
                    lotNo: req.body.lotNo,
                    prcId: parseInt(req.body.prcId),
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

    newScrapTempDetail: async (req, res) => {
        try {
            await prisma.scrapTempDetail.create({
                data: {
                    scrapTempId: req.body.scrapTempId,
                    defectNo: req.body.defectNo,
                    scrapQty: req.body.scrapQty,
                    unit: req.body.unit
                }
            })
            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },


    // newScrapTempDetail: async (req, res) => {
    //     try {
    //         await prisma.scrapTempDetail.create({
    //             data: {
    //                 scrapQty: req.body.scrapQty,
    //                 unit: req.body.unit,
    //                 ScrapTemp: {
    //                     connect: {
    //                         id: req.body.scrapTempId
    //                     }
    //                 },
    //                 Defect: {
    //                     connect: {
    //                         defectNo: req.body.defectNo
    //                     }
    //                 }
    //             }
    //         });
    //         return res.send({ message: "success" });
    //     } catch (e) {
    //         return res.status(500).send({ error: e.message });
    //     }
    // },

    listScrapTempDetail: async (req, res) => {
        try {
            const rows = await prisma.scrapTempDetail.findMany({
                select: {
                    id: true,
                    defectNo: true,
                    scrapQty: true,
                    unit: true,
                    // Defect: {
                    //     select: {
                    //         defectName: true
                    //     }
                    // }
                },
                where: {
                    scrapTempId: req.body.scrapTempId
                }
            });
            return res.send({ results: rows });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },

    removeScrapTempDetail: async (req, res) => {
        try {
            await prisma.scrapTempDetail.delete({
                where: {
                    id: parseInt(req.params.id)
                }
            })

            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },

    updateScrapTempDetail: async (req, res) => {
        try {
            await prisma.scrapTempDetail.update({
                data: {
                    defectNo: req.body.defectNo,
                    scrapQty: req.body.scrapQty,
                    unit: req.body.unit,
                },
                where: {
                    id: parseInt(req.params.id)
                },
            });
            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },

    removeScrapTemp: async (req, res) => {
        try {
            const oldData = await prisma.scrapTemp.findFirst({
                where: {
                    userId: parseInt(req.params.id),
                },
                include: {
                    ScrapTempDetails: true
                }
            })

            if (!oldData) {
                return res.status(404).send({ message: "Data not found" });
            }

            await prisma.scrapTempDetail.deleteMany({
                where: {
                    scrapTempId: oldData.id
                }
            });

            // จากนั้นค่อยลบ SaleTemp
            await prisma.scrapTemp.delete({
                where: {
                    id: oldData.id
                }
            });

            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },

    endScrap: async (req, res) => {
        try {
            // ลบ ScrapTempDetail ที่ไม่มีค่าออก
            await prisma.scrapTempDetail.deleteMany({
                where: {
                    scrapTempId: req.body.scrapTempId,
                    scrapQty: 0
                }
            })
    
            const scrapTemps = await prisma.scrapTemp.findMany({
                include: {
                    ScrapTempDetails: {
                        include: {
                            Defect: true // เพิ่มการดึงข้อมูล Defect
                        }
                    }
                },
                where: {
                    userId: req.body.userId
                }
            })
            const hasDetails = scrapTemps.some(temp => temp.ScrapTempDetails.length > 0);
            if (!hasDetails) {
                return res.status(400).send({
                    error: true,
                    message: "กรุณาระบุรายการ Defect และจำนวนที่ต้องการทิ้ง"
                });
            }
    
            // สร้าง docNo
            const currentDate = new Date();
            const yearStr = currentDate.getFullYear().toString().slice(-2);
            const monthStr = (currentDate.getMonth() + 1).toString().padStart(2, '0');
            const prefix = `${yearStr}${monthStr}`;
    
            // หาเลขล่าสุดของเดือนปัจจุบัน
            const lastDoc = await prisma.billScrap.findFirst({
                where: {
                    docNo: {
                        startsWith: prefix
                    }
                },
                orderBy: {
                    docNo: 'desc'
                }
            });
    
            let newRunningNo;
            if (lastDoc) {
                const lastRunningNo = parseInt(lastDoc.docNo.slice(-5));
                newRunningNo = (lastRunningNo + 1).toString().padStart(5, '0');
            } else {
                newRunningNo = '00001';
            }
    
            const docNo = `${prefix}${newRunningNo}`;
    
            const billScrap = await prisma.billScrap.create({
                data: {
                    docNo: docNo,
                    userId: req.body.userId
                }
            })
    
            for (let i = 0; i < scrapTemps.length; i++) {
                const item = scrapTemps[i]
                if (item.ScrapTempDetails.length > 0) {
                    for (let j = 0; j < item.ScrapTempDetails.length; j++) {
                        const detail = item.ScrapTempDetails[j];
                        // ดึง defectName จาก Defect relation
                        const defectInfo = await prisma.defect.findUnique({
                            where: {
                                defectNo: detail.defectNo
                            }
                        });
                        
                        await prisma.billScrapDetail.create({
                            data: {
                                billScrapId: billScrap.id,
                                itemNo: item.itemNo,
                                wosNo: item.wosNo,
                                dieNo: item.dieNo,
                                lotNo: req.body.lotNo,
                                prcId: parseInt(item.prcId),
                                defectNo: detail.defectNo,
                                defectName: defectInfo?.defectName || '', // เพิ่ม defectName
                                scrapQty: detail.scrapQty,
                                unit: detail.unit
                            }   
                        })
                    }
                }
            }
    
            // clear scrap temp and detail
            for (let i = 0; i < scrapTemps.length; i++) {
                const item = scrapTemps[i]
                await prisma.scrapTempDetail.deleteMany({
                    where: {
                        scrapTempId: item.id
                    }
                })
            }
    
            await prisma.scrapTemp.deleteMany({
                where: {
                    userId: req.body.userId
                }
            })
    
            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },

    getTempDetails: async (req, res) => {
        try {
            const scrapTempId = parseInt(req.params.id);

            const details = await prisma.scrapTempDetail.findMany({
                where: {
                    scrapTempId: scrapTempId
                },
                include: {
                    Defect: {
                        select: {
                            defectName: true
                        }
                    }
                },
                orderBy: {
                    defectNo: 'asc'
                }
            });

            return res.send(details);
        } catch (e) {
            return res.status(500).send({
                error: true,
                message: e.message
            });
        }
    },


    // getTempDetails: async (req, res) => {
    //     try {
    //         const scrapTempId = parseInt(req.params.id);

    //         // Query scrapTempDetail
    //         const details = await prisma.scrapTempDetail.findMany({
    //             where: {
    //                 scrapTempId: scrapTempId
    //             },
    //             orderBy: {
    //                 defectNo: 'asc'
    //             }
    //         });

    //         // ดึง defectIds ทั้งหมดจาก details
    //         const defectIds = details.map((detail) => detail.defectId).filter(Boolean);

    //         // Query defectName จาก Defect โดยใช้ defectIds
    //         const defects = await prisma.defect.findMany({
    //             where: {
    //                 id: { in: defectIds }
    //             },
    //             select: {
    //                 id: true,
    //                 defectName: true
    //             }
    //         });

    //         // สร้างแผนที่ defectId กับ defectName
    //         const defectMap = defects.reduce((map, defect) => {
    //             map[defect.id] = defect.defectName;
    //             return map;
    //         }, {});

    //         // เพิ่ม defectName เข้าไปในแต่ละ detail
    //         const result = details.map((detail) => ({
    //             ...detail,
    //             defectName: defectMap[detail.defectId] || null
    //         }));

    //         return res.send(result);
    //     } catch (e) {
    //         return res.status(500).send({
    //             error: true,
    //             message: e.message
    //         });
    //     }
    // }
}