// ============================================================
// GMAO – Verescence MES | Shared Mock Data
// Replace with real OData calls via SAP BTP destination
// ============================================================

var GMAO_MOCK = (function () {
    "use strict";

    var equipment = [
        { EqId: "EQ-10001234", EqDesc: "Presse Hydraulique PH-01",    WorkCenter: "WC-MECA", Plant: "MSLB", FuncLoc: "MSLB-PROD-LINE1" },
        { EqId: "EQ-10001235", EqDesc: "Four de Fusion FU-02",        WorkCenter: "WC-ELEC", Plant: "MSLB", FuncLoc: "MSLB-PROD-LINE1" },
        { EqId: "EQ-10001236", EqDesc: "Convoyeur Principal CV-01",   WorkCenter: "WC-MECA", Plant: "MSLB", FuncLoc: "MSLB-CONV-01"    },
        { EqId: "EQ-10001237", EqDesc: "Compresseur Air CP-05",       WorkCenter: "WC-UTIL", Plant: "MSLB", FuncLoc: "MSLB-UTIL-01"    },
        { EqId: "EQ-10001238", EqDesc: "Robot Soudure ABB IRB-6700",  WorkCenter: "WC-AUTO", Plant: "MSLB", FuncLoc: "MSLB-ROB-01"     },
        { EqId: "EQ-10001239", EqDesc: "Pompe Circulation PC-03",     WorkCenter: "WC-UTIL", Plant: "MSLB", FuncLoc: "MSLB-UTIL-02"    },
        { EqId: "EQ-10001240", EqDesc: "Tour CNC TNC-12",             WorkCenter: "WC-MECA", Plant: "MSLB", FuncLoc: "MSLB-USINAGE-01" },
        { EqId: "EQ-10001241", EqDesc: "Armoire Électrique AE-07",    WorkCenter: "WC-ELEC", Plant: "MSLB", FuncLoc: "MSLB-ELEC-01"    }
    ];

    var workCenters = [
        { WCId: "WC-MECA", WCDesc: "Atelier Mécanique",  Plant: "MSLB" },
        { WCId: "WC-ELEC", WCDesc: "Atelier Électrique", Plant: "MSLB" },
        { WCId: "WC-UTIL", WCDesc: "Utilités",           Plant: "MSLB" },
        { WCId: "WC-AUTO", WCDesc: "Automatisme",        Plant: "MSLB" }
    ];

    var technicians = [
        { PersNo: "P00100", Name: "Jean Dupont",      WorkCenter: "WC-MECA" },
        { PersNo: "P00101", Name: "Marie Martin",     WorkCenter: "WC-MECA" },
        { PersNo: "P00102", Name: "Pierre Durand",    WorkCenter: "WC-ELEC" },
        { PersNo: "P00103", Name: "Sophie Bernard",   WorkCenter: "WC-ELEC" },
        { PersNo: "P00104", Name: "Luc Petit",        WorkCenter: "WC-UTIL" },
        { PersNo: "P00105", Name: "Claire Rousseau",  WorkCenter: "WC-AUTO" },
        { PersNo: "P00106", Name: "Ahmed Benali",     WorkCenter: "WC-MECA" },
        { PersNo: "P00107", Name: "Isabelle Moreau",  WorkCenter: "WC-AUTO" }
    ];

    var documents = [
        { DocId: "DOC-001", OTNo: "400000101", DocName: "Schéma pneumatique soufflage", DocType: "PDF", Date: "2026-04-20" },
        { DocId: "DOC-002", OTNo: "400000101", DocName: "Photo avant intervention",      DocType: "JPG", Date: "2026-04-21" },
        { DocId: "DOC-003", OTNo: "400000103", DocName: "Notice remplacement joints",    DocType: "PDF", Date: "2026-04-18" }
    ];

    // Load or initialize notifications
    var notifications = JSON.parse(localStorage.getItem("gmao_notifications"));
    if (!notifications) {
        notifications = [
            {
                NotifNo: "200000001", Type: "C1", SapStatus: "OSNO", MesStatus: "Emis",
                Equipment: "EQ-10001234", EquipDesc: "Presse Hydraulique PH-01",
                FuncLoc: "MSLB-PROD-LINE1", Requestor: "OPERATEUR01",
                Description: "Fuite huile hydraulique sur vérin principal",
                LongText: "Constatée lors du démarrage poste matin. Huile visible sous la machine. Risque glissade.",
                CreatedAt: "2026-04-21T06:15:00", OTNumber: "", Priority: "1"
            },
            {
                NotifNo: "200000002", Type: "ZT", SapStatus: "OSNO", MesStatus: "Emis",
                Equipment: "EQ-10001236", EquipDesc: "Convoyeur Principal CV-01",
                FuncLoc: "MSLB-CONV-01", Requestor: "OPERATEUR02",
                Description: "Bruit anormal moteur convoyeur droite",
                LongText: "Bruit de frottement détecté depuis 2 jours. S'intensifie à vitesse maximale.",
                CreatedAt: "2026-04-21T08:30:00", OTNumber: "", Priority: "1"
            },
            {
                NotifNo: "200000003", Type: "ZA", SapStatus: "VERL", MesStatus: "Créé",
                Equipment: "EQ-10001238", EquipDesc: "Robot Soudure ABB IRB-6700",
                FuncLoc: "MSLB-ROB-01", Requestor: "OPERATEUR01",
                Description: "Amélioration système de soufflage torche",
                LongText: "Proposition d'installation d'un second système de soufflage pour réduire les projections.",
                CreatedAt: "2026-04-20T14:00:00", OTNumber: "400000101", Priority: "1"
            },
            {
                NotifNo: "200000004", Type: "C1", SapStatus: "CLSD", MesStatus: "Refusée",
                Equipment: "EQ-10001237", EquipDesc: "Compresseur Air CP-05",
                FuncLoc: "MSLB-UTIL-01", Requestor: "OPERATEUR03",
                Description: "Remplacement filtre air comprimé",
                LongText: "Refus : intervention planifiée au prochain arrêt programmé. Motif : hors urgence.",
                CreatedAt: "2026-04-19T10:00:00", OTNumber: "", Priority: "1"
            }
        ];
        localStorage.setItem("gmao_notifications", JSON.stringify(notifications));
    }

    // Load or initialize work orders
    var workOrders = JSON.parse(localStorage.getItem("gmao_workorders"));
    if (!workOrders) {
        workOrders = [
            {
                OTNo: "400000101", Type: "ZMEJ", SapStatus: "REL", MesStatus: "En cours",
                Equipment: "EQ-10001238", EquipDesc: "Robot Soudure ABB IRB-6700",
                FuncLoc: "MSLB-ROB-01", WorkCenter: "WC-AUTO",
                Technician: "P00105", TechnicianName: "Claire Rousseau",
                Requestor: "OPERATEUR01", CreatedAt: "2026-04-20T14:30:00",
                Description: "Amélioration système de soufflage torche",
                Duration: 4, Headcount: 2, NotifNo: "200000003",
                StartedAt: "2026-04-21T08:00:00", MesCreated: true
            },
            {
                OTNo: "400000102", Type: "ZPRE", SapStatus: "CRTD", MesStatus: "En attente",
                Equipment: "EQ-10001237", EquipDesc: "Compresseur Air CP-05",
                FuncLoc: "MSLB-UTIL-01", WorkCenter: "WC-UTIL",
                Technician: "P00104", TechnicianName: "Luc Petit",
                Requestor: "OPERATEUR04", CreatedAt: "2026-04-21T09:00:00",
                Description: "Remplacement filtres et vérification circuit",
                Duration: 2, Headcount: 1, NotifNo: "200000005",
                StartedAt: null, MesCreated: true
            },
            {
                OTNo: "400000103", Type: "ZCOR", SapStatus: "PCNF", MesStatus: "Suspendu",
                Equipment: "EQ-10001234", EquipDesc: "Presse Hydraulique PH-01",
                FuncLoc: "MSLB-PROD-LINE1", WorkCenter: "WC-MECA",
                Technician: "P00100", TechnicianName: "Jean Dupont",
                Requestor: "OPERATEUR01", CreatedAt: "2026-04-20T07:00:00",
                Description: "Remplacement joint vérin hydraulique principal",
                Duration: 3, Headcount: 2, NotifNo: "200000006",
                StartedAt: "2026-04-20T08:00:00", MesCreated: true
            },
            {
                OTNo: "400000104", Type: "ZCOR", SapStatus: "TECO", MesStatus: "Terminé",
                Equipment: "EQ-10001235", EquipDesc: "Four de Fusion FU-02",
                FuncLoc: "MSLB-PROD-LINE1", WorkCenter: "WC-ELEC",
                Technician: "P00102", TechnicianName: "Pierre Durand",
                Requestor: "OPERATEUR02", CreatedAt: "2026-04-19T13:00:00",
                Description: "Remplacement résistance chauffante zone 3",
                Duration: 5, Headcount: 1, NotifNo: "200000007",
                StartedAt: "2026-04-19T14:00:00", MesCreated: true
            }
        ];
        localStorage.setItem("gmao_workorders", JSON.stringify(workOrders));
    }

    // Counters for generating new numbers
    var _notifCounter = parseInt(localStorage.getItem("gmao_notif_counter") || "200000010", 10);
    var _otCounter    = parseInt(localStorage.getItem("gmao_ot_counter") || "400000110", 10);

    // Helpers to save state
    function saveNotifs() { localStorage.setItem("gmao_notifications", JSON.stringify(notifications)); }
    function saveOTs() { localStorage.setItem("gmao_workorders", JSON.stringify(workOrders)); }
    function saveCounters() {
        localStorage.setItem("gmao_notif_counter", _notifCounter.toString());
        localStorage.setItem("gmao_ot_counter", _otCounter.toString());
    }

    return {
        // --- Added for easy clearing of mock data ---
        resetMockData: function() {
            localStorage.removeItem("gmao_notifications");
            localStorage.removeItem("gmao_workorders");
            localStorage.removeItem("gmao_notif_counter");
            localStorage.removeItem("gmao_ot_counter");
            window.location.reload();
        },

        getEquipment:     function () { return equipment.slice(); },
        getWorkCenters:   function () { return workCenters.slice(); },
        getTechnicians:   function () { return technicians.slice(); },
        getNotifications: function () { return notifications.slice(); },
        getWorkOrders:    function () { return workOrders.slice(); },
        getDocuments:     function (otNo) { return documents.filter(function(d){ return d.OTNo === otNo; }); },

        getEquipmentById: function (id) { return equipment.find(function(e){ return e.EqId === id; }); },
        getWorkCenterById: function (id) { return workCenters.find(function(w){ return w.WCId === id; }); },
        getTechniciansByWC: function (wc) { return technicians.filter(function(t){ return t.WorkCenter === wc; }); },
        getTechnicianByNo: function (no) { return technicians.find(function(t){ return t.PersNo === no; }); },

        getNotifTypeForOrder: function (orderType, arretMachine) {
            if (arretMachine) { return "C1"; }
            var map = { ZCOR: "C1", ZPRE: "ZT", ZMEJ: "ZA" };
            return map[orderType] || "C1";
        },

        getOrderTypeFromNotif: function (notifType) {
            var map = { C1: "ZCOR", ZT: "ZPRE", ZA: "ZMEJ" };
            return map[notifType] || "ZCOR";
        },

        getOrderTypeLabel: function (type) {
            var map = { ZCOR: "Maintenance Corrective", ZPRE: "Maintenance Préventive", ZMEJ: "Amélioration" };
            return map[type] || type;
        },

        getNotifTypeLabel: function (type) {
            var map = { C1: "Maintenance Corrective", ZT: "Maintenance Préventive", ZA: "Amélioration" };
            return map[type] || type;
        },

        getMesStatusState: function (status) {
            var map = {
                "Emis":      "Warning",
                "Créé":      "Success",
                "Refusée":   "Error",
                "En attente":"Warning",
                "En cours":  "Success",
                "Suspendu":  "Error",
                "Terminé":   "None"
            };
            return map[status] || "None";
        },

        // ── Simulated SAP API calls (return promises) ──────────────────

        createNotification: function (data) {
            return new Promise(function (resolve) {
                setTimeout(function () {
                    var notifNo = "20" + (++_notifCounter);
                    notifications.push({
                        NotifNo: notifNo, Type: data.Type, SapStatus: "OSNO", MesStatus: "Emis",
                        Equipment: data.Equipment, EquipDesc: data.EquipDesc,
                        FuncLoc: data.FuncLoc, Requestor: data.Requestor || "MES_USER",
                        Description: data.Description, LongText: data.LongText || "",
                        CreatedAt: new Date().toISOString(), OTNumber: "", Priority: "1"
                    });
                    saveNotifs();
                    saveCounters();
                    resolve({ NotifNo: notifNo });
                }, 400);
            });
        },

        createWorkOrder: function (data) {
            return new Promise(function (resolve) {
                setTimeout(function () {
                    var otNo = "40" + (++_otCounter);
                    workOrders.push({
                        OTNo: otNo, Type: data.Type, SapStatus: "REL", MesStatus: "En attente",
                        Equipment: data.Equipment, EquipDesc: data.EquipDesc,
                        FuncLoc: data.FuncLoc, WorkCenter: data.WorkCenter,
                        Technician: data.Technician, TechnicianName: data.TechnicianName,
                        Requestor: data.Requestor || "MES_USER",
                        CreatedAt: new Date().toISOString(),
                        Description: data.Description, Duration: data.Duration || 0,
                        Headcount: data.Headcount || 1, NotifNo: data.NotifNo || "",
                        StartedAt: null, MesCreated: true
                    });
                    saveOTs();
                    saveCounters();
                    resolve({ OTNo: otNo });
                }, 400);
            });
        },

        releaseWorkOrder: function (otNo) {
            return new Promise(function (resolve) {
                setTimeout(function () {
                    var ot = workOrders.find(function(w){ return w.OTNo === otNo; });
                    if (ot) { 
                        ot.SapStatus = "REL"; 
                        ot.MesStatus = "En cours"; 
                        saveOTs();
                    }
                    resolve({ OTNo: otNo });
                }, 300);
            });
        },

        confirmWorkOrder: function (otNo, data) {
            return new Promise(function (resolve) {
                setTimeout(function () {
                    var ot = workOrders.find(function(w){ return w.OTNo === otNo; });
                    if (ot) {
                        ot.SapStatus = data.partial ? "PCNF" : "CNF";
                        ot.MesStatus = data.partial ? "Suspendu" : "Terminé";
                        if (data.duration) { ot.Duration = data.duration; }
                        saveOTs();
                    }
                    resolve({ OTNo: otNo });
                }, 300);
            });
        },

        techCloseWorkOrder: function (otNo) {
            return new Promise(function (resolve) {
                setTimeout(function () {
                    var ot = workOrders.find(function(w){ return w.OTNo === otNo; });
                    if (ot) { 
                        ot.SapStatus = "TECO"; 
                        ot.MesStatus = "Terminé"; 
                        saveOTs();
                    }
                    resolve({ OTNo: otNo });
                }, 300);
            });
        },

        closeNotification: function (notifNo) {
            return new Promise(function (resolve) {
                setTimeout(function () {
                    var n = notifications.find(function(x){ return x.NotifNo === notifNo; });
                    if (n) { 
                        n.SapStatus = "CLSD"; 
                        n.MesStatus = "Refusée"; 
                        saveNotifs();
                    }
                    resolve({ NotifNo: notifNo });
                }, 300);
            });
        },

        approveNotification: function (notifNo, otNo) {
            return new Promise(function (resolve) {
                setTimeout(function () {
                    var n = notifications.find(function(x){ return x.NotifNo === notifNo; });
                    if (n) { 
                        n.SapStatus = "VERL"; 
                        n.MesStatus = "Créé"; 
                        n.OTNumber = otNo; 
                        saveNotifs();
                    }
                    resolve({ NotifNo: notifNo });
                }, 300);
            });
        },

        rejectNotification: function (notifNo, motif) {
            return new Promise(function (resolve) {
                setTimeout(function () {
                    var n = notifications.find(function(x){ return x.NotifNo === notifNo; });
                    if (n) {
                        n.SapStatus = "CLSD"; n.MesStatus = "Refusée";
                        n.LongText = (n.LongText ? n.LongText + "\n\n" : "") + "MOTIF DE REFUS: " + motif;
                        saveNotifs();
                    }
                    resolve({ NotifNo: notifNo });
                }, 300);
            });
        },

        startWorkOrder: function (otNo) {
            return new Promise(function (resolve) {
                setTimeout(function () {
                    var ot = workOrders.find(function(w){ return w.OTNo === otNo; });
                    if (ot) { 
                        ot.SapStatus = "REL"; 
                        ot.MesStatus = "En cours"; 
                        ot.StartedAt = new Date().toISOString(); 
                        saveOTs();
                    }
                    resolve({ OTNo: otNo });
                }, 300);
            });
        },

        reassignWorkOrder: function (otNo, techNo, techName) {
            return new Promise(function (resolve) {
                setTimeout(function () {
                    var ot = workOrders.find(function(w){ return w.OTNo === otNo; });
                    if (ot) { 
                        ot.Technician = techNo; 
                        ot.TechnicianName = techName; 
                        saveOTs();
                    }
                    resolve({ OTNo: otNo });
                }, 300);
            });
        }
    };
}());
