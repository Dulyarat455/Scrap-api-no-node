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

    createWosTemp: async (req, res) => {
        try {
            const {
                wosNo,
                itemNo,
                itemName,
                dieNo,
                lotNo,
                quantity,
                prcName,
                mcNo,
                location,
                userId
            } = req.body;

            // 1. ตรวจสอบ fields ที่จำเป็น
            const requiredFields = [
                'wosNo', 'itemNo', 'itemName', 'dieNo', 'lotNo',
                'quantity', 'prcName', 'mcNo', 'location', 'userId'
            ];

            const missingFields = requiredFields.filter(field => !req.body[field]);
            if (missingFields.length > 0) {
                return res.status(400).json({
                    error: `Missing required fields: ${missingFields.join(', ')}`
                });
            }

            // 2. ค้นหา seqNo จาก Routing
            const routing = await prisma.routing.findFirst({
                where: {
                    itemNo: itemNo,
                    prcName: prcName,
                    status: 'use'
                }
            });

            if (!routing) {
                return res.status(400).json({
                    // error: `Process ${prcName} not found for item ${itemNo}`
                    error: `Process ${prcName} ไม่สามารถ input item ${itemNo} ได้`

                });
            }

            // 3. ตรวจสอบเงื่อนไขตาม seqNo
            if (routing.seqNo === 1) {
                // กรณีเป็น Process แรก
                const existingWosBox = await prisma.wosBox.findUnique({
                    where: { wosNo }
                });

                if (existingWosBox) {
                    return res.status(400).json({
                        // error: `WOS No ${wosNo} already exists in WosBox`
                        error: `WOS No ${wosNo} มีการบันทึกแล้ว`
                    });
                }
            } else {
                // กรณีเป็น Process ต่อไป
                const currentWosBox = await prisma.wosBox.findUnique({
                    where: { wosNo }
                });

                if (!currentWosBox) {
                    return res.status(400).json({
                        // error: `WOS No ${wosNo} not found in WosBox`
                        error: `ไม่พบ WOS No ${wosNo} ที่ต้องการเพิ่ม หรือยังไม่ถูก Input มาจาก Process 1`
                    });
                }

                if (currentWosBox.status !== 'active') {
                    return res.status(400).json({
                        error: `WOS No ${wosNo} status is ${currentWosBox.status}, only active WOS can be processed`
                    });
                }

                // หา current process ของ WOS
                const currentRouting = await prisma.routing.findFirst({
                    where: {
                        itemNo: itemNo,
                        prcName: currentWosBox.currentPrcName,
                        status: 'use'
                    }
                });

                if (!currentRouting) {
                    return res.status(400).json({
                        error: 'Current process not found'
                    });
                }

                // ตรวจสอบว่า process ที่จะทำต้องเป็นลำดับถัดไปเท่านั้น
                // if (routing.seqNo !== currentRouting.seqNo + 1) {
                //     return res.status(400).json({
                //         error: `Invalid process sequence. Expected sequence ${currentRouting.seqNo + 1} but got ${routing.seqNo}`
                //     });
                // }

                // เป็น Process เดิม หรือถัดไปเท่านั้น
                if (routing.seqNo !== currentRouting.seqNo && routing.seqNo !== currentRouting.seqNo + 1) {
                    return res.status(400).json({
                        error: `Process ไม่ถูกต้อง Process ปัจจุบันคือลำดับที่ ${currentRouting.seqNo}, สามารถ Input ได้เฉพาะงาน Process ลำดับที่ ${currentRouting.seqNo + 1} เท่านั้น (Skip process)`
                        // error: `Invalid process sequence. Current sequence is ${currentRouting.seqNo}, you can only move to sequence ${currentRouting.seqNo} (current) or ${currentRouting.seqNo + 1} (next) but got ${routing.seqNo}`
                    });
                }
            }

            // 4. สร้าง WOS Temp เมื่อผ่านเงื่อนไขทั้งหมด
            const newWosTemp = await prisma.wosTemp.create({
                data: {
                    wosNo,
                    itemNo,
                    itemName,
                    dieNo,
                    lotNo,
                    quantity,
                    prcName,
                    mcNo,
                    location,
                    userId
                }
            });

            return res.status(201).json({
                message: 'WOS Temp created successfully',
                data: newWosTemp
            });

        } catch (error) {
            console.error('Error creating WOS Temp:', error);
            return res.status(500).json({
                error: 'Internal server error',
                details: error.message
            });
        }
    },
    getWosTempList: async (req, res) => {
        try {
            const { userId } = req.body;

            // ตรวจสอบว่ามี userId หรือไม่
            if (!userId) {
                return res.status(400).json({
                    error: 'userId is required'
                });
            }

            // ดึงข้อมูล WosTemp โดยเรียงตามเวลาล่าสุด
            const wosTempList = await prisma.wosTemp.findMany({
                where: {
                    userId: userId
                },
                orderBy: {
                    id: 'desc'  // เรียงจากรายการล่าสุด
                },
                select: {
                    id: true,
                    wosNo: true,
                    itemNo: true,
                    itemName: true,
                    dieNo: true,
                    lotNo: true,
                    quantity: true,
                    prcName: true,
                    mcNo: true,
                    location: true
                }
            });

            // ถ้าไม่พบข้อมูล
            if (wosTempList.length === 0) {
                return res.json({
                    message: 'No WOS Temp data found',
                    data: []
                });
            }

            return res.json({
                message: 'Success',
                data: wosTempList,
                total: wosTempList.length
            });

        } catch (error) {
            console.error('Error fetching WOS Temp list:', error);
            return res.status(500).json({
                error: 'Internal server error',
                details: error.message
            });
        }
    },
    updateQty: async (req, res) => {
        try {
            await prisma.wosTemp.update({
                data: {
                    quantity: req.body.quantity,
                }, where: {
                    id: req.body.id
                }
            })
            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    removeWOS: async (req, res) => {
        try {
            await prisma.wosTemp.delete({
                where: {
                    id: parseInt(req.params.id)
                }
            })

            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },

    removeAllWOS: async (req, res) => {
        try {
            await prisma.wosTemp.deleteMany({
                where: {
                    userId: parseInt(req.params.userId)
                }
            })

            return res.send({ message: "success" });
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    confirmWOS: async (req, res) => {
        try {
            const { userId } = req.params;

            const result = await prisma.$transaction(async (tx) => {
                const wosTemps = await tx.wosTemp.findMany({
                    where: { userId: Number(userId) }
                });

                if (!wosTemps || wosTemps.length === 0) {
                    throw new Error('No WOS data found for confirmation');
                }

                const processedWOS = [];

                for (const temp of wosTemps) {
                    // ตรวจสอบ Process Sequence
                    const routing = await tx.routing.findFirst({
                        where: {
                            itemNo: temp.itemNo,
                            prcName: temp.prcName,
                            status: 'use'
                        }
                    });

                    if (!routing) {
                        throw new Error(`Process ${temp.prcName} not found for item ${temp.itemNo}`);
                    }

                    if (routing.seqNo === 1) {
                        // Process แรก - สร้าง WosBox ใหม่
                        const existingWosBox = await tx.wosBox.findUnique({
                            where: { wosNo: temp.wosNo }
                        });

                        if (existingWosBox) {
                            throw new Error(`WOS No ${temp.wosNo} already exists`);
                        }

                        // สร้าง WosBox
                        await tx.wosBox.create({
                            data: {
                                wosNo: temp.wosNo,
                                itemNo: temp.itemNo,
                                dieNo: temp.dieNo,
                                lotNo: temp.lotNo,
                                quantity: temp.quantity,
                                status: 'active',
                                currentLocation: temp.location,
                                currentPrcName: temp.prcName,
                                currentMcNo: temp.mcNo
                            }
                        });

                        // สร้าง WosMovement สำหรับ process แรก
                        await tx.wosMovement.create({
                            data: {
                                wosNo: temp.wosNo,
                                fromLocation: null,
                                toLocation: temp.location,
                                fromPrcName: null,
                                toPrcName: temp.prcName,
                                mcNo: temp.mcNo,
                                userId: Number(userId),
                                type: 'start',
                                quantity: temp.quantity,
                                remarks: `Process sequence: ${routing.seqNo}`
                            }
                        });
                    } else {
                        // Process ต่อเนื่อง
                        const currentWosBox = await tx.wosBox.findUnique({
                            where: { wosNo: temp.wosNo }
                        });

                        if (!currentWosBox) {
                            // throw new Error(`WOS No ${temp.wosNo} not found`);
                            throw new Error(`ไม่พบ WOS No ${wosNo} ที่ต้องการเพิ่ม`);
                            
                        }

                        // ดึงข้อมูล WosMovement ล่าสุด
                        const lastMovement = await tx.wosMovement.findFirst({
                            where: { wosNo: temp.wosNo },
                            orderBy: { moveDate: 'desc' }
                        });

                        if (!lastMovement) {
                            throw new Error(`No previous movement found for WOS ${temp.wosNo}`);
                        }

                        // ตรวจสอบ process sequence
                        const currentRouting = await tx.routing.findFirst({
                            where: {
                                itemNo: temp.itemNo,
                                prcName: currentWosBox.currentPrcName,
                                status: 'use'
                            }
                        });

                        if (!currentRouting) {
                            throw new Error('Current process not found');
                        }
                        // งานต้องเป็น Process ถัดไปเท่านั้น
                        // if (routing.seqNo !== currentRouting.seqNo + 1) {
                        //     throw new Error(`Invalid process sequence. Expected sequence ${currentRouting.seqNo + 1} but got ${routing.seqNo}`);
                        // }

                        // ตรวจสอบ process sequence
                        if (routing.seqNo !== currentRouting.seqNo && routing.seqNo !== currentRouting.seqNo + 1) {
                            throw new Error(`Invalid process sequence. Current sequence is ${currentRouting.seqNo}, you can only move to sequence ${currentRouting.seqNo} (current) or ${currentRouting.seqNo + 1} (next) but got ${routing.seqNo}`);
                        }

                        // สร้าง type ตามเงื่อนไข
                        const movementType = routing.seqNo === currentRouting.seqNo ? 'reprocess' : 'start';

                        // อัพเดต WosBox
                        await tx.wosBox.update({
                            where: { wosNo: temp.wosNo },
                            data: {
                                currentLocation: temp.location,
                                currentPrcName: temp.prcName,
                                currentMcNo: temp.mcNo,
                                updateDate: new Date(new Date().getTime() + (7 * 60 * 60 * 1000))
                            }
                        });

                        // สร้าง WosMovement สำหรับ process ต่อเนื่อง
                        await tx.wosMovement.create({
                            data: {
                                wosNo: temp.wosNo,
                                fromLocation: lastMovement.toLocation, // ใช้ location ล่าสุด
                                toLocation: temp.location,
                                fromPrcName: lastMovement.toPrcName, // ใช้ process ล่าสุด
                                toPrcName: temp.prcName,
                                mcNo: temp.mcNo,
                                userId: Number(userId),
                                type: movementType,
                                quantity: temp.quantity,
                                remarks: `Process sequence: ${routing.seqNo}`
                            }
                        });
                    }

                    processedWOS.push(temp.wosNo);
                }

                // ลบข้อมูลจาก WosTemp
                await tx.wosTemp.deleteMany({
                    where: { userId: Number(userId) }
                });

                return { count: processedWOS.length, wosNumbers: processedWOS };
            });

            return res.json({
                message: 'WOS confirmed successfully',
                processedCount: result.count,
                processedWOS: result.wosNumbers
            });

        } catch (error) {
            console.error('Confirm WOS Error:', error);
            return res.status(500).send({
                error: error.message
            });
        }
    },
    moveToWosTemp: async (req, res) => {
        try {
            const {
                location,
                itemNo,
                itemName,
                wosNo,
                dieNo,
                lotNo,
                quantity,
                userId
            } = req.body;

            // 1. ตรวจสอบ fields ที่จำเป็น
            const requiredFields = [
                'location', 'itemNo', 'itemName', 'wosNo',
                'dieNo', 'lotNo', 'quantity', 'userId'
            ];

            const missingFields = requiredFields.filter(field => !req.body[field]);
            if (missingFields.length > 0) {
                return res.status(400).json({
                    error: `Missing required fields: ${missingFields.join(', ')}`
                });
            }

            // 2. ดึงข้อมูลจาก WosBox
            const currentWosBox = await prisma.wosBox.findUnique({
                where: { wosNo }
            });

            if (!currentWosBox) {
                return res.status(400).json({
                    error: `WOS No ${wosNo} not found in WosBox`
                });
            }

            if (currentWosBox.status !== 'active' && currentWosBox.status !== 'hold') {
                return res.status(400).json({
                    error: `WOS No ${wosNo} status is ${currentWosBox.status}, only active or hold WOS can be moved`
                });
            }
            // 3. สร้าง WOS Temp ด้วยข้อมูลจาก WosBox
            const newWosTemp = await prisma.wosTemp.create({
                data: {
                    wosNo,
                    itemNo,
                    itemName,
                    dieNo,
                    lotNo,
                    quantity,
                    prcName: currentWosBox.currentPrcName,  // ใช้ค่าจาก WosBox
                    mcNo: currentWosBox.currentMcNo || '',  // ใช้ค่าจาก WosBox
                    location,
                    userId: Number(userId)
                }
            });

            return res.status(201).json({
                message: 'Part moved to WOS Temp successfully',
                data: newWosTemp
            });

        } catch (error) {
            console.error('Error moving part to WOS Temp:', error);
            return res.status(500).json({
                error: 'Internal server error',
                details: error.message
            });
        }
    },
    confirmMoveWOS: async (req, res) => {
        try {
            const { userId } = req.params;

            const result = await prisma.$transaction(async (tx) => {
                const wosTemps = await tx.wosTemp.findMany({
                    where: { userId: Number(userId) }
                });

                if (!wosTemps || wosTemps.length === 0) {
                    throw new Error('No WOS data found for confirmation');
                }

                const processedWOS = [];

                for (const temp of wosTemps) {
                    // ตรวจสอบ Process Sequence
                    const routing = await tx.routing.findFirst({
                        where: {
                            itemNo: temp.itemNo,
                            prcName: temp.prcName,
                            status: 'use'
                        }
                    });

                    if (!routing) {
                        throw new Error(`Process ${temp.prcName} not found for item ${temp.itemNo}`);
                    }

                    // Process ต่อเนื่อง
                    const currentWosBox = await tx.wosBox.findUnique({
                        where: { wosNo: temp.wosNo }
                    });

                    if (!currentWosBox) {
                        throw new Error(`WOS No ${temp.wosNo} not found`);
                    }

                    // ดึงข้อมูล WosMovement ล่าสุด
                    const lastMovement = await tx.wosMovement.findFirst({
                        where: { wosNo: temp.wosNo },
                        orderBy: { moveDate: 'desc' }
                    });

                    if (!lastMovement) {
                        throw new Error(`No previous movement found for WOS ${temp.wosNo}`);
                    }

                    // ตรวจสอบ process sequence
                    const currentRouting = await tx.routing.findFirst({
                        where: {
                            itemNo: temp.itemNo,
                            prcName: currentWosBox.currentPrcName,
                            status: 'use'
                        }
                    });

                    if (!currentRouting) {
                        throw new Error('Current process not found');
                    }
                    // งานต้องเป็น Process ถัดไปเท่านั้น
                    // if (routing.seqNo !== currentRouting.seqNo + 1) {
                    //     throw new Error(`Invalid process sequence. Expected sequence ${currentRouting.seqNo + 1} but got ${routing.seqNo}`);
                    // }

                    // ตรวจสอบ process sequence
                    if (routing.seqNo !== currentRouting.seqNo) {
                        throw new Error(`Invalid process sequence. Current sequence is ${currentRouting.seqNo}, you can only move to sequence ${currentRouting.seqNo} but got ${routing.seqNo}`);
                    }

                    // อัพเดต WosBox
                    await tx.wosBox.update({
                        where: { wosNo: temp.wosNo },
                        data: {
                            currentLocation: temp.location,
                            currentPrcName: temp.prcName,
                            currentMcNo: temp.mcNo,
                            updateDate: new Date(new Date().getTime() + (7 * 60 * 60 * 1000))
                        }
                    });

                    // สร้าง WosMovement สำหรับ process ต่อเนื่อง
                    await tx.wosMovement.create({
                        data: {
                            wosNo: temp.wosNo,
                            fromLocation: lastMovement.toLocation, // ใช้ location ล่าสุด
                            toLocation: temp.location,
                            fromPrcName: lastMovement.toPrcName, // ใช้ process ล่าสุด
                            toPrcName: temp.prcName,
                            mcNo: temp.mcNo,
                            userId: Number(userId),
                            type: 'move',
                            quantity: temp.quantity,
                            remarks: `Process sequence: ${routing.seqNo}`
                        }
                    });


                    processedWOS.push(temp.wosNo);
                }

                // ลบข้อมูลจาก WosTemp
                await tx.wosTemp.deleteMany({
                    where: { userId: Number(userId) }
                });

                return { count: processedWOS.length, wosNumbers: processedWOS };
            });

            return res.json({
                message: 'WOS confirmed successfully',
                processedCount: result.count,
                processedWOS: result.wosNumbers
            });

        } catch (error) {
            console.error('Confirm WOS Error:', error);
            return res.status(500).send({
                error: error.message
            });
        }
    },
    fetchPartInLocation: async (req, res) => {
        try {
            const { currentLocation, userId } = req.body;

            // ตรวจสอบ fields ที่จำเป็น
            if (!currentLocation || !userId) {
                return res.status(400).json({
                    error: 'Location and userId are required'
                });
            }

            // ดึงข้อมูลจาก WosBox ตาม location
            const partsInLocation = await prisma.wosBox.findMany({
                where: {
                    currentLocation: currentLocation,
                    status: {
                        in: ['active', 'hold']
                    }
                },
                include: {
                    part: {
                        select: {
                            itemName: true
                        }
                    }
                }
            });

            // สร้าง WosTemp จากข้อมูลที่ได้
            const createdWosTemps = await Promise.all(
                partsInLocation.map(async (part) => {
                    return await prisma.wosTemp.create({
                        data: {
                            wosNo: part.wosNo,
                            itemNo: part.itemNo,
                            itemName: part.part.itemName,
                            dieNo: part.dieNo,
                            lotNo: part.lotNo,
                            quantity: part.quantity,
                            prcName: part.currentPrcName,
                            mcNo: part.currentMcNo || '',
                            location: currentLocation,
                            userId: Number(userId)
                        }
                    });
                })
            );

            return res.json({
                message: 'Parts fetched and added to WosTemp successfully',
                data: createdWosTemps
            });

        } catch (error) {
            console.error('Error in fetchPartInLocation:', error);
            return res.status(500).json({
                error: error.message
            });
        }
    },
    confirmMoveLocationWOS: async (req, res) => {
        try {
            const { userId } = req.params;
            const { currentLocation } = req.body
            const result = await prisma.$transaction(async (tx) => {
                const wosTemps = await tx.wosTemp.findMany({
                    where: { userId: Number(userId) }
                });

                if (!wosTemps || wosTemps.length === 0) {
                    throw new Error('No WOS data found for confirmation');
                }

                const processedWOS = [];

                for (const temp of wosTemps) {
                    // ตรวจสอบ Process Sequence
                    const routing = await tx.routing.findFirst({
                        where: {
                            itemNo: temp.itemNo,
                            prcName: temp.prcName,
                            status: 'use'
                        }
                    });

                    if (!routing) {
                        throw new Error(`Process ${temp.prcName} not found for item ${temp.itemNo}`);
                    }

                    // Process ต่อเนื่อง
                    const currentWosBox = await tx.wosBox.findUnique({
                        where: { wosNo: temp.wosNo }
                    });

                    if (!currentWosBox) {
                        throw new Error(`WOS No ${temp.wosNo} not found`);
                    }

                    // ดึงข้อมูล WosMovement ล่าสุด
                    const lastMovement = await tx.wosMovement.findFirst({
                        where: { wosNo: temp.wosNo },
                        orderBy: { moveDate: 'desc' }
                    });

                    if (!lastMovement) {
                        throw new Error(`No previous movement found for WOS ${temp.wosNo}`);
                    }

                    // ตรวจสอบ process sequence
                    const currentRouting = await tx.routing.findFirst({
                        where: {
                            itemNo: temp.itemNo,
                            prcName: currentWosBox.currentPrcName,
                            status: 'use'
                        }
                    });

                    if (!currentRouting) {
                        throw new Error('Current process not found');
                    }
                    // งานต้องเป็น Process ถัดไปเท่านั้น
                    // if (routing.seqNo !== currentRouting.seqNo + 1) {
                    //     throw new Error(`Invalid process sequence. Expected sequence ${currentRouting.seqNo + 1} but got ${routing.seqNo}`);
                    // }

                    // ตรวจสอบ process sequence
                    if (routing.seqNo !== currentRouting.seqNo) {
                        throw new Error(`Invalid process sequence. Current sequence is ${currentRouting.seqNo}, you can only move to sequence ${currentRouting.seqNo} but got ${routing.seqNo}`);
                    }

                    // อัพเดต WosBox
                    await tx.wosBox.update({
                        where: { wosNo: temp.wosNo },
                        data: {
                            currentLocation: currentLocation,
                            currentPrcName: temp.prcName,
                            currentMcNo: temp.mcNo,
                            updateDate: new Date(new Date().getTime() + (7 * 60 * 60 * 1000))
                        }
                    });

                    // สร้าง WosMovement สำหรับ process ต่อเนื่อง
                    await tx.wosMovement.create({
                        data: {
                            wosNo: temp.wosNo,
                            fromLocation: lastMovement.toLocation, // ใช้ location ล่าสุด
                            toLocation: currentLocation,
                            fromPrcName: lastMovement.toPrcName, // ใช้ process ล่าสุด
                            toPrcName: temp.prcName,
                            mcNo: temp.mcNo,
                            userId: Number(userId),
                            type: 'move',
                            quantity: temp.quantity,
                            remarks: `Process sequence: ${routing.seqNo}`
                        }
                    });


                    processedWOS.push(temp.wosNo);
                }

                // ลบข้อมูลจาก WosTemp
                await tx.wosTemp.deleteMany({
                    where: { userId: Number(userId) }
                });

                return { count: processedWOS.length, wosNumbers: processedWOS };
            });

            return res.json({
                message: 'WOS confirmed successfully',
                processedCount: result.count,
                processedWOS: result.wosNumbers
            });

        } catch (error) {
            console.error('Confirm WOS Error:', error);
            return res.status(500).send({
                error: error.message
            });
        }
    },
    addShipmentToWosTemp: async (req, res) => {
        try {
            const {
                location,
                itemNo,
                itemName,
                wosNo,
                dieNo,
                lotNo,
                quantity,
                userId
            } = req.body;

            // 1. ตรวจสอบ fields ที่จำเป็น 
            const requiredFields = [
                'location', 'itemNo', 'itemName', 'wosNo',
                'dieNo', 'lotNo', 'quantity', 'userId'
            ];

            const missingFields = requiredFields.filter(field => !req.body[field]);
            if (missingFields.length > 0) {
                return res.status(400).json({
                    error: `Missing required fields: ${missingFields.join(', ')}`
                });
            }

            // 2. ดึงข้อมูลจาก WosBox
            const currentWosBox = await prisma.wosBox.findUnique({
                where: { wosNo }
            });

            if (!currentWosBox) {
                return res.status(400).json({
                    error: `WOS No ${wosNo} not found in WosBox`
                });
            }

            if (currentWosBox.status !== 'active') {
                return res.status(400).json({
                    error: `WOS No ${wosNo} status is ${currentWosBox.status}, only active can be moved`
                });
            }

            // 3. ตรวจสอบว่าเป็น Process สุดท้ายหรือไม่
            const allProcesses = await prisma.routing.findMany({
                where: {
                    itemNo: itemNo,
                    status: 'use'
                },
                orderBy: {
                    seqNo: 'asc'
                }
            });

            if (allProcesses.length === 0) {
                return res.status(400).json({
                    error: `No process found for item ${itemNo}`
                });
            }

            const lastProcess = allProcesses[allProcesses.length - 1];
            const currentProcess = await prisma.routing.findFirst({
                where: {
                    itemNo: itemNo,
                    prcName: currentWosBox.currentPrcName,
                    status: 'use'
                }
            });

            if (!currentProcess) {
                return res.status(400).json({
                    error: 'Current process not found'
                });
            }

            // ตรวจสอบว่าเป็น Process สุดท้ายหรือไม่
            if (currentProcess.seqNo !== lastProcess.seqNo) {
                return res.status(400).json({
                    error: `Cannot move to SHIPMENT. Current process (${currentProcess.prcName}) is not the last process. Last process should be ${lastProcess.prcName}`
                });
            }

            // 4. สร้าง WOS Temp เมื่อผ่านการตรวจสอบทั้งหมด
            const newWosTemp = await prisma.wosTemp.create({
                data: {
                    wosNo,
                    itemNo,
                    itemName,
                    dieNo,
                    lotNo,
                    quantity,
                    prcName: 'SHIPMENT',
                    mcNo: currentWosBox.currentMcNo || '',
                    location,
                    userId: Number(userId)
                }
            });

            return res.status(201).json({
                message: 'Part moved to SHIPMENT successfully',
                data: newWosTemp
            });

        } catch (error) {
            console.error('Error moving part to SHIPMENT:', error);
            return res.status(500).json({
                error: 'Internal server error',
                details: error.message
            });
        }
    },
    confirmShipWOS: async (req, res) => {
        try {
            const { userId } = req.params;
            const { invoice } = req.body;

            const result = await prisma.$transaction(async (tx) => {
                const wosTemps = await tx.wosTemp.findMany({
                    where: { userId: Number(userId) }
                });

                if (!wosTemps || wosTemps.length === 0) {
                    throw new Error('No WOS data found for confirmation');
                }

                const processedWOS = [];

                for (const temp of wosTemps) {
                    // ตรวจสอบ WosBox
                    const currentWosBox = await tx.wosBox.findUnique({
                        where: { wosNo: temp.wosNo }
                    });

                    if (!currentWosBox) {
                        throw new Error(`WOS No ${temp.wosNo} not found`);
                    }

                    // ตรวจสอบ Status
                    if (currentWosBox.status !== 'active') {
                        throw new Error(`WOS No ${temp.wosNo} status is ${currentWosBox.status}, only active WOS can be processed`);
                    }

                    // ดึงข้อมูล Process ทั้งหมดของ Item
                    const allProcesses = await tx.routing.findMany({
                        where: {
                            itemNo: temp.itemNo,
                            status: 'use'
                        },
                        orderBy: {
                            seqNo: 'asc'
                        }
                    });

                    if (allProcesses.length === 0) {
                        throw new Error(`No processes found for item ${temp.itemNo}`);
                    }

                    // หา Process ปัจจุบัน
                    const currentProcess = await tx.routing.findFirst({
                        where: {
                            itemNo: temp.itemNo,
                            prcName: currentWosBox.currentPrcName,
                            status: 'use'
                        }
                    });

                    if (!currentProcess) {
                        throw new Error('Current process not found');
                    }

                    // ตรวจสอบว่าเป็น Process สุดท้ายหรือไม่
                    const lastProcess = allProcesses[allProcesses.length - 1];
                    if (currentProcess.seqNo !== lastProcess.seqNo) {
                        throw new Error(`Cannot move to SHIPMENT. Current process (${currentProcess.prcName}) is not the last process. Last process should be ${lastProcess.prcName}`);
                    }

                    // ดึงข้อมูล WosMovement ล่าสุด
                    const lastMovement = await tx.wosMovement.findFirst({
                        where: { wosNo: temp.wosNo },
                        orderBy: { moveDate: 'desc' }
                    });

                    if (!lastMovement) {
                        throw new Error(`No previous movement found for WOS ${temp.wosNo}`);
                    }

                    // อัพเดต WosBox
                    await tx.wosBox.update({
                        where: { wosNo: temp.wosNo },
                        data: {
                            currentLocation: temp.location,
                            currentPrcName: temp.prcName,
                            // currentMcNo: temp.mcNo,
                            currentMcNo: null, // เซ็ตเป็น null เมื่อปิด WOS
                            status: 'finished', // เปลี่ยน status เป็น finished
                            updateDate: new Date(new Date().getTime() + (7 * 60 * 60 * 1000)),
                            remarks: invoice
                        }
                    });

                    // สร้าง WosMovement
                    await tx.wosMovement.create({
                        data: {
                            wosNo: temp.wosNo,
                            fromLocation: lastMovement.toLocation,
                            toLocation: temp.location,
                            fromPrcName: lastMovement.toPrcName,
                            toPrcName: temp.prcName,
                            // mcNo: temp.mcNo,
                            mcNo: null,
                            userId: Number(userId),
                            type: 'finish',
                            quantity: temp.quantity,
                            remarks: `SHIPMENT: ${invoice}`
                        }
                    });

                    processedWOS.push(temp.wosNo);
                }

                // ลบข้อมูลจาก WosTemp
                await tx.wosTemp.deleteMany({
                    where: { userId: Number(userId) }
                });

                return { count: processedWOS.length, wosNumbers: processedWOS };
            });

            return res.json({
                message: 'WOS shipped successfully',
                processedCount: result.count,
                processedWOS: result.wosNumbers
            });

        } catch (error) {
            console.error('Ship WOS Error:', error);
            return res.status(500).send({
                error: error.message
            });
        }
    },
    addCloseWosToTemp: async (req, res) => {
        try {
            const {
                itemNo,
                itemName,
                wosNo,
                dieNo,
                lotNo,
                quantity,
                userId
            } = req.body;

            // 1. ตรวจสอบ fields ที่จำเป็น 
            const requiredFields = [
                'itemNo', 'itemName', 'wosNo',
                'dieNo', 'lotNo', 'quantity', 'userId'
            ];

            const missingFields = requiredFields.filter(field => !req.body[field]);
            if (missingFields.length > 0) {
                return res.status(400).json({
                    error: `Missing required fields: ${missingFields.join(', ')}`
                });
            }

            // 2. ตรวจสอบ ItemType ใน Routing
            const routing = await prisma.routing.findFirst({
                where: {
                    itemNo: itemNo,
                    status: 'use'
                }
            });

            if (!routing) {
                return res.status(400).json({
                    error: `No routing found for item ${itemNo}`
                });
            }

            if (routing.itemType !== 'W') {
                return res.status(400).json({
                    error: `ItemType must be 'W' for closing WOS. Current ItemType is '${routing.itemType}'`
                });
            }

            // 3. ดึงข้อมูลจาก WosBox
            const currentWosBox = await prisma.wosBox.findUnique({
                where: { wosNo }
            });

            if (!currentWosBox) {
                return res.status(400).json({
                    error: `WOS No ${wosNo} not found in WosBox`
                });
            }

            if (currentWosBox.status !== 'active') {
                return res.status(400).json({
                    error: `WOS No ${wosNo} status is ${currentWosBox.status}, only active can be closed`
                });
            }

            // 4. สร้าง WOS Temp
            const newWosTemp = await prisma.wosTemp.create({
                data: {
                    wosNo,
                    itemNo,
                    itemName,
                    dieNo,
                    lotNo,
                    quantity,
                    prcName: 'CLOSED',
                    mcNo: currentWosBox.currentMcNo || '',
                    location: currentWosBox.currentLocation || '',
                    userId: Number(userId)
                }
            });

            return res.status(201).json({
                message: 'Part added to close WOS successfully',
                data: newWosTemp
            });

        } catch (error) {
            console.error('Error adding part to close WOS:', error);
            return res.status(500).json({
                error: 'Internal server error',
                details: error.message
            });
        }
    },
    confirmCloseWOS: async (req, res) => {
        try {
            const { userId } = req.params;
            const { refWosNo } = req.body;

            const result = await prisma.$transaction(async (tx) => {
                const wosTemps = await tx.wosTemp.findMany({
                    where: { userId: Number(userId) }
                });

                if (!wosTemps || wosTemps.length === 0) {
                    throw new Error('No WOS data found for confirmation');
                }

                const processedWOS = [];

                for (const temp of wosTemps) {
                    // ตรวจสอบ WosBox
                    const currentWosBox = await tx.wosBox.findUnique({
                        where: { wosNo: temp.wosNo }
                    });

                    if (!currentWosBox) {
                        throw new Error(`WOS No ${temp.wosNo} not found`);
                    }

                    // ตรวจสอบ Status
                    if (currentWosBox.status !== 'active') {
                        throw new Error(`WOS No ${temp.wosNo} status is ${currentWosBox.status}, only active WOS can be processed`);
                    }

                    // ตรวจสอบ ItemType ใน Routing
                    const routing = await tx.routing.findFirst({
                        where: {
                            itemNo: temp.itemNo,
                            status: 'use'
                        }
                    });

                    if (!routing) {
                        throw new Error(`No routing found for item ${temp.itemNo}`);
                    }

                    if (routing.itemType !== 'W') {
                        throw new Error(`ItemType must be 'W' for closing WOS. Current ItemType is '${routing.itemType}'`);
                    }

                    // ดึงข้อมูล WosMovement ล่าสุด
                    const lastMovement = await tx.wosMovement.findFirst({
                        where: { wosNo: temp.wosNo },
                        orderBy: { moveDate: 'desc' }
                    });

                    if (!lastMovement) {
                        throw new Error(`No previous movement found for WOS ${temp.wosNo}`);
                    }

                    // อัพเดต WosBox
                    await tx.wosBox.update({
                        where: { wosNo: temp.wosNo },
                        data: {
                            currentLocation: temp.location,
                            currentPrcName: temp.prcName,
                            currentMcNo: null, // เซ็ตเป็น null เมื่อปิด WOS
                            status: 'closed',
                            updateDate: new Date(new Date().getTime() + (7 * 60 * 60 * 1000)),
                            remarks: `Close WOS - Ref: ${refWosNo}`
                        }
                    });

                    // สร้าง WosMovement
                    await tx.wosMovement.create({
                        data: {
                            wosNo: temp.wosNo,
                            fromLocation: lastMovement.toLocation,
                            toLocation: temp.location,
                            fromPrcName: lastMovement.toPrcName,
                            toPrcName: temp.prcName,
                            mcNo: null,
                            userId: Number(userId),
                            type: 'close',
                            quantity: temp.quantity,
                            remarks: `Close WOS - Ref: ${refWosNo}`
                        }
                    });

                    processedWOS.push(temp.wosNo);
                }

                // ลบข้อมูลจาก WosTemp
                await tx.wosTemp.deleteMany({
                    where: { userId: Number(userId) }
                });

                return { count: processedWOS.length, wosNumbers: processedWOS };
            });

            return res.json({
                message: 'WOS closed successfully',
                processedCount: result.count,
                processedWOS: result.wosNumbers
            });

        } catch (error) {
            console.error('Close WOS Error:', error);
            return res.status(500).send({
                error: error.message
            });
        }
    },

}