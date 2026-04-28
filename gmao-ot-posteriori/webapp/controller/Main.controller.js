sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast"
], function (Controller, JSONModel, MessageBox, MessageToast) {
    "use strict";

    // ── Load MockData ──────────────────────────────────────────────────────────
    (function () {
        if (typeof GMAO_MOCK === "undefined") {
            var s = document.createElement("script");
            s.src = window.location.origin + "/webapp/model/MockData.js?v=" + Date.now();
            document.head.appendChild(s);
        }
    }());

    return Controller.extend("gmao.otposteriori.controller.Main", {

        onInit: function () {
            this._oModel = this.getOwnerComponent().getModel();
            var that = this;
            var attempts = 0;
            var waitForMock = function () {
                attempts++;
                if (typeof GMAO_MOCK !== "undefined") {
                    that._updateDerivedNotifType();
                } else if (attempts < 30) {
                    setTimeout(waitForMock, 300);
                } else {
                    MessageToast.show("Erreur: impossible de charger les données mock.");
                }
            };
            setTimeout(waitForMock, 400);
        },

        onNavBack: function () {
            window.location.href = "../../launchpad/index.html";
        },

        // ── Derived notification type ──────────────────────────────────────────

        _updateDerivedNotifType: function () {
            var oM = this._oModel;
            if (!oM || typeof GMAO_MOCK === "undefined") { return; }
            var arret     = oM.getProperty("/arretMachine") || false;
            var orderType = oM.getProperty("/selectedOrderType") || "ZCOR";
            var notifType = GMAO_MOCK.getNotifTypeForOrder(orderType, arret);
            var labels    = { C1: "Avis C1 – Corrective", ZT: "Avis ZT – Préventive", ZA: "Avis ZA – Amélioration" };
            oM.setProperty("/derivedNotifTypeLabel", labels[notifType] || notifType);
            oM.setProperty("/derivedNotifType", notifType);
        },

        onArretMachineChange: function () {
            if (this._oModel.getProperty("/arretMachine")) {
                this._oModel.setProperty("/selectedOrderType", "ZCOR");
                this.byId("orderTypeSelect").setSelectedKey("ZCOR");
            }
            this._updateDerivedNotifType();
        },

        onOrderTypeChange: function () {
            this._updateDerivedNotifType();
        },

        // ── Value Help: Equipment ──────────────────────────────────────────────

        onEquipmentValueHelp: function () {
            if (typeof GMAO_MOCK === "undefined") { MessageToast.show("Données en cours de chargement..."); return; }
            var oVHModel = new JSONModel({ items: GMAO_MOCK.getEquipment() });
            this._openVHDialog("_oEquipDlg", "Sélectionner un Équipement", oVHModel,
                function (oCtx) {
                    var d = oCtx.getObject();
                    this._oModel.setProperty("/equipId",   d.EqId);
                    this._oModel.setProperty("/equipDesc", d.EqDesc);
                    this._oModel.setProperty("/wcId",      d.WorkCenter);
                    var wc = GMAO_MOCK.getWorkCenterById(d.WorkCenter);
                    this._oModel.setProperty("/wcDesc",   wc ? wc.WCDesc : d.WorkCenter);
                    this._oModel.setProperty("/funcLoc",  d.FuncLoc);
                    this._oModel.setProperty("/equipValueState", "None");
                    this._oModel.setProperty("/technicianPersNo", "");
                    this._oModel.setProperty("/technicianName",   "");
                }.bind(this),
                [
                    { label: "Équipement", path: "EqDesc"  },
                    { label: "N° SAP",     path: "EqId"    },
                    { label: "Zone",       path: "FuncLoc" }
                ]
            );
        },

        // ── Value Help: Work Center ────────────────────────────────────────────

        onWorkCenterValueHelp: function () {
            if (typeof GMAO_MOCK === "undefined") { MessageToast.show("Données en cours de chargement..."); return; }
            var oVHModel = new JSONModel({ items: GMAO_MOCK.getWorkCenters() });
            this._openVHDialog("_oWCDlg", "Sélectionner un Poste de Travail", oVHModel,
                function (oCtx) {
                    var d = oCtx.getObject();
                    this._oModel.setProperty("/wcId",   d.WCId);
                    this._oModel.setProperty("/wcDesc", d.WCDesc);
                    this._oModel.setProperty("/technicianPersNo", "");
                    this._oModel.setProperty("/technicianName",   "");
                }.bind(this),
                [
                    { label: "Poste", path: "WCDesc" },
                    { label: "Code",  path: "WCId"   }
                ]
            );
        },

        // ── Value Help: Technician ─────────────────────────────────────────────

        onTechnicianValueHelp: function () {
            if (typeof GMAO_MOCK === "undefined") { MessageToast.show("Données en cours de chargement..."); return; }
            var wcId  = this._oModel.getProperty("/wcId");
            var techs = wcId ? GMAO_MOCK.getTechniciansByWC(wcId) : GMAO_MOCK.getTechnicians();
            var oVHModel = new JSONModel({ items: techs });
            this._openVHDialog("_oTechDlg", "Sélectionner un Technicien", oVHModel,
                function (oCtx) {
                    var d = oCtx.getObject();
                    this._oModel.setProperty("/technicianPersNo", d.PersNo);
                    this._oModel.setProperty("/technicianName",   d.Name);
                    this._oModel.setProperty("/techValueState",   "None");
                }.bind(this),
                [
                    { label: "Nom",   path: "Name"   },
                    { label: "N° Personnel", path: "PersNo" }
                ]
            );
        },

        // ── Generic VH dialog builder ──────────────────────────────────────────
        // Uses sap.m.Table for reliable row-tap handling via selectionChange

        _openVHDialog: function (dlgKey, title, oVHModel, fnConfirm, aColumns) {
            var that = this;

            // Destroy old dialog each time so we always get fresh data
            if (this[dlgKey]) {
                this[dlgKey].destroy();
                this[dlgKey] = null;
            }

            var oColumnTemplate = new sap.m.ColumnListItem({
                type: "Active",
                cells: aColumns.map(function (col) {
                    return new sap.m.Text({ text: "{vhModel>" + col.path + "}" });
                })
            });

            var oTable = new sap.m.Table({
                growing: false,
                mode: "None",
                columns: aColumns.map(function (col) {
                    return new sap.m.Column({ header: new sap.m.Label({ text: col.label }) });
                }),
                items: {
                    path: "vhModel>/items",
                    template: oColumnTemplate
                },
                itemPress: function (oEvent) {
                    var oItem = oEvent.getParameter("listItem");
                    if (oItem) {
                        fnConfirm(oItem.getBindingContext("vhModel"));
                        that[dlgKey].close();
                    }
                }
            });
            oTable.setModel(oVHModel, "vhModel");

            this[dlgKey] = new sap.m.Dialog({
                title: title,
                contentWidth: "480px",
                contentHeight: "50%",
                content: [oTable],
                endButton: new sap.m.Button({
                    text: "Annuler",
                    press: function () { that[dlgKey].close(); }
                })
            });
            this.getView().addDependent(this[dlgKey]);
            this[dlgKey].open();
        },

        // ── Validation ────────────────────────────────────────────────────────

        _validate: function () {
            var oM = this._oModel;
            var ok = true;

            if (!oM.getProperty("/equipId")) {
                oM.setProperty("/equipValueState", "Error"); ok = false;
            } else { oM.setProperty("/equipValueState", "None"); }

            if (!oM.getProperty("/dateDebut")) {
                oM.setProperty("/dateDebutValueState", "Error"); ok = false;
            } else { oM.setProperty("/dateDebutValueState", "None"); }

            if (!oM.getProperty("/dateFin")) {
                oM.setProperty("/dateFinValueState", "Error"); ok = false;
            } else { oM.setProperty("/dateFinValueState", "None"); }

            if (!oM.getProperty("/technicianPersNo")) {
                oM.setProperty("/techValueState", "Error"); ok = false;
            } else { oM.setProperty("/techValueState", "None"); }

            var dur = parseFloat(oM.getProperty("/duration"));
            if (!dur || dur <= 0) {
                oM.setProperty("/durationValueState", "Error"); ok = false;
            } else { oM.setProperty("/durationValueState", "None"); }

            if (!oM.getProperty("/description")) {
                oM.setProperty("/descValueState", "Error"); ok = false;
            } else { oM.setProperty("/descValueState", "None"); }

            return ok;
        },

        // ── Create OT ────────────────────────────────────────────────────────

        onCreerOrdre: function () {
            if (!this._validate()) {
                MessageToast.show("Veuillez remplir tous les champs obligatoires.");
                return;
            }

            if (typeof GMAO_MOCK === "undefined") {
                MessageBox.error("Le service de données n'est pas disponible. Rechargez la page.");
                return;
            }

            var oM   = this._oModel;
            var that = this;

            MessageBox.confirm(
                "Cette action va créer, lancer, confirmer et clôturer l'OT et l'Avis en une seule étape. Continuer ?",
                {
                    title: "Confirmation – Création OT à Posteriori",
                    actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
                    onClose: function (sAction) {
                        if (sAction === MessageBox.Action.OK) {
                            that._executeSAPSequence();
                        }
                    }
                }
            );
        },

        _executeSAPSequence: function () {
            var oM       = this._oModel;
            var that     = this;
            var desc     = oM.getProperty("/description");
            var orderType= oM.getProperty("/selectedOrderType");
            var notifType= oM.getProperty("/derivedNotifType") || "C1";
            var arret    = oM.getProperty("/arretMachine");

            oM.setProperty("/busy", true);

            var notifPayload = {
                Type:       notifType,
                Equipment:  oM.getProperty("/equipId"),
                EquipDesc:  oM.getProperty("/equipDesc"),
                FuncLoc:    oM.getProperty("/funcLoc") || "",
                Description: desc,
                LongText:   oM.getProperty("/catalogue") || "",
                Requestor:  oM.getProperty("/currentUser"),
                MalfStart:  arret ? oM.getProperty("/dateDebut") : null,
                MalfEnd:    arret ? oM.getProperty("/dateFin")   : null
            };

            GMAO_MOCK.createNotification(notifPayload)
            .then(function (r1) {
                return GMAO_MOCK.createWorkOrder({
                    Type:          orderType,
                    Equipment:     oM.getProperty("/equipId"),
                    EquipDesc:     oM.getProperty("/equipDesc"),
                    FuncLoc:       oM.getProperty("/funcLoc") || "",
                    WorkCenter:    oM.getProperty("/wcId"),
                    Technician:    oM.getProperty("/technicianPersNo"),
                    TechnicianName:oM.getProperty("/technicianName"),
                    Description:   desc,
                    Duration:      parseFloat(oM.getProperty("/duration")),
                    Headcount:     oM.getProperty("/headcount"),
                    NotifNo:       r1.NotifNo
                }).then(function (r2) {
                    return GMAO_MOCK.releaseWorkOrder(r2.OTNo)
                    .then(function () {
                        return GMAO_MOCK.confirmWorkOrder(r2.OTNo, {
                            partial: false,
                            duration: parseFloat(oM.getProperty("/duration")),
                            technician: oM.getProperty("/technicianPersNo")
                        });
                    }).then(function () {
                        return GMAO_MOCK.techCloseWorkOrder(r2.OTNo);
                    }).then(function () {
                        return GMAO_MOCK.closeNotification(r1.NotifNo);
                    }).then(function () {
                        oM.setProperty("/busy", false);
                        MessageBox.success(
                            "OT et Avis créés et clôturés avec succès !\n\nN° OT : " + r2.OTNo + "\nN° Avis : " + r1.NotifNo,
                            { title: "Création Réussie", onClose: function () { that._resetForm(); } }
                        );
                    });
                });
            }).catch(function (err) {
                oM.setProperty("/busy", false);
                MessageBox.error("Erreur lors de la création : " + (err.message || String(err)));
            });
        },

        // ── Reset / Cancel ────────────────────────────────────────────────────

        _resetForm: function () {
            var oM = this._oModel;
            oM.setProperty("/equipId",           "");
            oM.setProperty("/equipDesc",         "");
            oM.setProperty("/wcId",              "");
            oM.setProperty("/wcDesc",            "");
            oM.setProperty("/funcLoc",           "");
            oM.setProperty("/arretMachine",      false);
            oM.setProperty("/dateDebut",         "");
            oM.setProperty("/dateFin",           "");
            oM.setProperty("/selectedOrderType", "ZCOR");
            oM.setProperty("/technicianPersNo",  "");
            oM.setProperty("/technicianName",    "");
            oM.setProperty("/duration",          "");
            oM.setProperty("/headcount",         1);
            oM.setProperty("/description",       "");
            oM.setProperty("/catalogue",         "");
            ["equip","dateDebut","dateFin","tech","duration","desc"].forEach(function (k) {
                oM.setProperty("/" + k + "ValueState", "None");
            });
            this._updateDerivedNotifType();
        },

        onAnnuler: function () {
            var that = this;
            MessageBox.confirm("Annuler la saisie ? Les données seront perdues.", {
                onClose: function (sAction) {
                    if (sAction === MessageBox.Action.OK) { that._resetForm(); }
                }
            });
        }
    });
});
