const express = require("express");
const app = express();
const bodyParser = require("body-parser");
const cors = require("cors");
const fileUpload = require("express-fileupload");
// const exceljs = require("exceljs");

//
//Routing
//
const userController = require('./controllers/UserController')
const defectController = require('./controllers/DefectController')
const partController = require('./controllers/PartController');
const dieController = require("./controllers/DieController");
const routingController = require('./controllers/RoutingController')
const scrapTempController = require('./controllers/ScrapTempController')
const reportController = require('./controllers/ReportController')
const machineController = require('./controllers/MachineController')
const machineRoutingController = require('./controllers/MachineRoutingController')
const wosController = require('./controllers/WosController')

app.use(cors());
app.use(fileUpload());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use("/uploads", express.static("./uploads"));

//
// UserController
//
app.post('/api/user/signIn', (req, res) => userController.signin(req, res))
app.get('/api/user/list', (req, res) => userController.list(req, res))
app.post('/api/user/create', (req, res) => userController.create(req, res))
app.put('/api/user/update', (req, res) => userController.update(req, res))
app.delete('/api/user/remove/:id', (req, res) => userController.remove(req, res))
app.post('/api/user/uploadFormExcel', (req, res) => userController.uploadFormExcel(req, res))
app.get('/api/user/downloadExcel', (req, res) => userController.downloadExcel(req, res))
app.get('/api/user/getLevelFromToken', (req, res) => userController.getLevelFromToken(req, res))
app.post('/api/user/filterEmpNo', (req, res) => userController.filterEmpNo(req, res))
app.post('/api/user/signin-rfid', (req, res) => userController.signinRfid(req, res))


//
// DefectController
//
app.get('/api/defect/list', (req, res) => defectController.list(req, res))
app.post('/api/defect/create', (req, res) => defectController.create(req, res))
app.put('/api/defect/update', (req, res) => defectController.update(req, res))
app.delete('/api/defect/remove/:id', (req, res) => defectController.remove(req, res))
app.post('/api/defect/uploadFormExcel', (req, res) => defectController.uploadFormExcel(req, res))
app.get('/api/defect/downloadExcel', (req, res) => defectController.downloadExcel(req, res))
app.post('/api/defect/filterDefectName', (req, res) => defectController.filterDefectName(req, res))
app.get('/api/defect/listDefect', (req, res) => defectController.listDefect(req, res))

//
// PartController
//
app.get('/api/part/list', (req, res) => partController.list(req, res))
app.post('/api/part/create', (req, res) => partController.create(req, res))
app.put('/api/part/update', (req, res) => partController.update(req, res))
app.delete('/api/part/remove/:id', (req, res) => partController.remove(req, res))
app.post('/api/part/uploadFormExcel', (req, res) => partController.uploadFormExcel(req, res))
app.get('/api/part/downloadExcel', (req, res) => partController.downloadExcel(req, res))
app.post('/api/part/filterItemNo', (req, res) => partController.filterItemNo(req, res))

//
// DieController
//
app.get('/api/die/list', (req, res) => dieController.list(req, res))
app.post('/api/die/create', (req, res) => dieController.create(req, res))
app.put('/api/die/update', (req, res) => dieController.update(req, res))
app.delete('/api/die/remove/:id', (req, res) => dieController.remove(req, res))
app.post('/api/die/uploadFormExcel', (req, res) => dieController.uploadFormExcel(req, res))
app.get('/api/die/downloadExcel', (req, res) => dieController.downloadExcel(req, res))
app.post('/api/die/filterItemNo', (req, res) => dieController.filterItemNo(req, res))

//
// RoutingController
//
app.get('/api/routing/list', (req, res) => routingController.list(req, res))
app.post('/api/routing/create', (req, res) => routingController.create(req, res))
app.put('/api/routing/update', (req, res) => routingController.update(req, res))
app.delete('/api/routing/remove/:id', (req, res) => routingController.remove(req, res))
app.get('/api/routing/downloadExcel', (req, res) => routingController.downloadExcel(req, res))
app.post('/api/routing/uploadFormExcel', (req, res) => routingController.uploadFormExcel(req, res))
app.post('/api/routing/filterItemNo', (req, res) => routingController.filterItemNo(req, res))
app.post('/api/routing/filterRoutingItemNo', (req, res) => routingController.filterRoutingItemNo(req, res))

//
// ScrapController
//
app.post('/api/scrapTemp/list', (req, res) => scrapTempController.list(req, res))
app.post('/api/scrapTemp/create', (req, res) => scrapTempController.create(req, res))
app.put('/api/scrapTemp/update', (req, res) => scrapTempController.update(req, res))
app.post('/api/scrapTemp/newScrapTempDetail', (req, res) => scrapTempController.newScrapTempDetail(req, res))
app.post('/api/scrapTemp/listScrapTempDetail', (req, res) => scrapTempController.listScrapTempDetail(req, res))
app.delete('/api/scrapTemp/removeScrapTempDetail/:id', (req, res) => scrapTempController.removeScrapTempDetail(req, res))
app.post('/api/scrapTemp/updateScrapTempDetail/:id', (req, res) => scrapTempController.updateScrapTempDetail(req, res))
app.delete('/api/scrapTemp/removeScrapTemp/:id', (req, res) => scrapTempController.removeScrapTemp(req, res))
app.post('/api/scrapTemp/endScrap', (req, res) => scrapTempController.endScrap(req, res))
app.get('/api/scrapTemp/getTempDetails/:id', (req, res) => scrapTempController.getTempDetails(req, res))

//
// ReportController
//
//Scrap
app.post('/api/report/scrapList', (req, res) => reportController.scrapList(req, res))
app.post('/api/report/downloadRPA', (req, res) => reportController.downloadRPA(req, res))
app.post('/api/report/downloadExcel', (req, res) => reportController.downloadExcel(req, res))
app.post('/api/report/getDashboardData', (req, res) => reportController.getDashboardData(req, res))
app.delete('/api/report/deleteScrap/:id', (req, res) => reportController.deleteScrap(req, res))
//Inventory
app.post('/api/report/inventoryList', (req, res) => reportController.inventoryList(req, res))
app.post('/api/report/downloadInventory', (req, res) => reportController.downloadInventory(req, res))
app.get('/api/report/routingHistory/:wosNo', (req, res) => reportController.routingHistory(req, res))
app.post('/api/report/machineOutput', (req, res) => reportController.machineOutput(req, res))


//
// MachineController
//
app.get('/api/machine/list', (req, res) => machineController.list(req, res))
app.post('/api/machine/create', (req, res) => machineController.create(req, res))
app.put('/api/machine/update', (req, res) => machineController.update(req, res))
app.delete('/api/machine/remove/:id', (req, res) => machineController.remove(req, res))
app.post('/api/machine/uploadFormExcel', (req, res) => machineController.uploadFormExcel(req, res))
app.get('/api/machine/downloadExcel', (req, res) => machineController.downloadExcel(req, res))
app.post('/api/machine/filterMcNo', (req, res) => machineController.filterMcNo(req, res))

//
// MachineRoutingController
//
app.get('/api/machinerouting/listProcessNames', (req, res) => machineRoutingController.listProcessNames(req, res))
app.get('/api/machinerouting/listMachineTypes', (req, res) => machineRoutingController.listMachineTypes(req, res))
app.get('/api/machinerouting/list', (req, res) => machineRoutingController.list(req, res))
app.post('/api/machinerouting/create', (req, res) => machineRoutingController.create(req, res))
app.put('/api/machinerouting/update', (req, res) => machineRoutingController.update(req, res))
app.delete('/api/machinerouting/remove/:id', (req, res) => machineRoutingController.remove(req, res))
app.post('/api/machinerouting/uploadFormExcel', (req, res) => machineRoutingController.uploadFormExcel(req, res))
app.get('/api/machinerouting/downloadExcel', (req, res) => machineRoutingController.downloadExcel(req, res))
app.post('/api/machinerouting/filterPrcName', (req, res) => machineRoutingController.filterPrcName(req, res))
app.post('/api/machinerouting/getMachinesByType', (req, res) => machineRoutingController.getMachinesByType(req, res))

//
// WosController
//
//production
app.post('/api/wos/createWosTemp', (req, res) => wosController.createWosTemp(req, res))
app.post('/api/wos/getWosTempList', (req, res) => wosController.getWosTempList(req, res))
app.put('/api/wos/updateQty', (req, res) => wosController.updateQty(req, res))
app.delete('/api/wos/removeWOS/:id', (req, res) => wosController.removeWOS(req, res))
app.delete('/api/wos/removeAllWOS/:userId', (req, res) => wosController.removeAllWOS(req, res))
app.post('/api/wos/confirmWOS/:userId', (req, res) => wosController.confirmWOS(req, res))
//movebywos-wos
app.post('/api/wos/moveToWosTemp', (req, res) => wosController.moveToWosTemp(req, res))
app.post('/api/wos/confirmMoveWOS/:userId', (req, res) => wosController.confirmMoveWOS(req, res))
//movebylocation
app.post('/api/wos/fetchPartInLocation', (req, res) => wosController.fetchPartInLocation(req, res))
app.post('/api/wos/confirmMoveLocationWOS/:userId', (req, res) => wosController.confirmMoveLocationWOS(req, res))
//shipment
app.post('/api/wos/addShipmentToWosTemp', (req, res) => wosController.addShipmentToWosTemp(req, res))
app.post('/api/wos/confirmShipWOS/:userId', (req, res) => wosController.confirmShipWOS(req, res))
//close
app.post('/api/wos/addCloseWosToTemp', (req, res) => wosController.addCloseWosToTemp(req, res))
app.post('/api/wos/confirmCloseWOS/:userId', (req, res) => wosController.confirmCloseWOS(req, res))
//reject
app.post('/api/wos/addRejectToWosTemp', (req, res) => wosController.addRejectToWosTemp(req, res))
app.post('/api/wos/confirmRejectWOS/:userId', (req, res) => wosController.confirmRejectWOS(req, res))

app.listen(3000, () => {
    console.log("API Server Running on port 3000 ...");
})

//
// Production PLB085
//
// app.listen(3001, () => {
//     console.log("API Server Running on port 3001 ...");
// })