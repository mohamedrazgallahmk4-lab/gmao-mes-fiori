sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/VBox",
    "sap/m/Label",
    "sap/m/Input",
    "sap/m/TextArea",
    "sap/m/Select",
    "sap/m/Text",
    "sap/ui/core/Item",
    "sap/m/StepInput",
    "sap/m/Table",
    "sap/m/Column",
    "sap/m/ColumnListItem",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], function (Controller, JSONModel, MessageBox, MessageToast, Dialog, Button, VBox, Label,
             Input, TextArea, Select, Text, Item, StepInput, MTable, Column, ColumnListItem,
             Filter, FilterOperator) {
    "use strict";

    (function () {
        if (typeof GMAO_MOCK === "undefined") {
            var s = document.createElement("script");
            s.src = window.location.origin + "/webapp/model/MockData.js?v=" + Date.now();
            document.head.appendChild(s);
        }
    }());

    return Controller.extend("gmao.affichageot.controller.Main", {

        onInit: function () {
            this._oModel = this.getOwnerComponent().getModel();
            var that = this;
            var attempts = 0;
            var waitForMock = function () {
                attempts++;
                if (typeof GMAO_MOCK !== "undefined") {
                    that._loadWorkOrders();
                } else if (attempts < 30) {
                    setTimeout(waitForMock, 300);
                } else {
                    MessageToast.show("Erreur: impossible de charger les données mock.");
                }
            };
            setTimeout(waitForMock, 400);
        },

        onNavBack: function () { window.location.href = "../../launchpad/index.html"; },

        _loadWorkOrders: function () {
            if (typeof GMAO_MOCK === "undefined") return;
            var oM      = this._oModel;
            var myOTs   = oM.getProperty("/filterMyOTs");
            var myPersNo= oM.getProperty("/currentUserPersNo");

            oM.setProperty("/busy", true);
            var that = this;
            setTimeout(function () {
                var all = GMAO_MOCK.getWorkOrders().filter(function (ot) { return ot.MesCreated; });
                if (myOTs) {
                    all = all.filter(function (ot) { return ot.Technician === myPersNo; });
                }
                oM.setProperty("/workOrders", all);
                oM.setProperty("/busy", false);

                var sel = oM.getProperty("/selectedOT");
                if (sel) {
                    var still = all.find(function (o) { return o.OTNo === sel.OTNo; });
                    oM.setProperty("/selectedOT", still || null);
                }
            }, 300);
        },

        onRefresh: function () {
            this._loadWorkOrders();
            MessageToast.show("Liste actualisée.");
        },

        onFilterChange: function () { this._loadWorkOrders(); },

        onOTSelect: function (oEvent) {
            var oItem = oEvent.getParameter("listItem");
            var oCtx  = oItem.getBindingContext();
            this._oModel.setProperty("/selectedOT", oCtx.getObject());
        },

        onSearchOT: function (oEvent) {
            var sVal = oEvent.getParameter("query") || "";
            var oBinding = this.byId("otTable").getBinding("items");
            if (sVal) {
                oBinding.filter([new Filter([
                    new Filter("OTNo",     FilterOperator.Contains, sVal),
                    new Filter("EquipDesc",FilterOperator.Contains, sVal)
                ], false)]);
            } else { oBinding.filter([]); }
        },

        formatDate: function (sDate) {
            if (!sDate) { return ""; }
            var d = new Date(sDate);
            var pad = function (n) { return String(n).padStart(2, "0"); };
            return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear() +
                   " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
        },

        formatStatusState: function (sStatus) {
            return (typeof GMAO_MOCK !== "undefined") ? GMAO_MOCK.getMesStatusState(sStatus) : "None";
        },

        onDemarrer: function () {
            if (typeof GMAO_MOCK === "undefined") { MessageToast.show("Données non disponibles"); return; }
            var sel = this._oModel.getProperty("/selectedOT");
            if (!sel) { return; }

            if (sel.MesStatus === "En cours") {
                MessageToast.show("Cet OT est déjà en cours par un autre technicien.");
                return;
            }

            var that = this;
            var myPersNo = this._oModel.getProperty("/currentUserPersNo");

            var msg = (sel.Technician !== myPersNo)
                ? "Vous n'êtes pas le technicien assigné à cet OT. L'OT sera démarré à votre nom dans MES, mais le technicien SAP reste inchangé. Continuer ?"
                : "Démarrer l'OT " + sel.OTNo + " ?";

            MessageBox.confirm(msg, {
                title: "Démarrer l'OT",
                onClose: function (sAction) {
                    if (sAction !== MessageBox.Action.OK) { return; }
                    that._oModel.setProperty("/busy", true);
                    GMAO_MOCK.startWorkOrder(sel.OTNo).then(function () {
                        that._oModel.setProperty("/busy", false);
                        MessageToast.show("OT " + sel.OTNo + " démarré.");
                        that._loadWorkOrders();
                    });
                }
            });
        },

        onPause: function () {
            var sel = this._oModel.getProperty("/selectedOT");
            if (!sel) { return; }
            this._oModel.setProperty("/pauseData", { duration: sel.Duration || 0 });
            this._openPauseDialog(sel);
        },

        _openPauseDialog: function (sel) {
            var that = this;
            var oM   = this._oModel;

            if (!this._oPauseDialog) {
                this._oPauseDurationInput = new StepInput({
                    value: "{/pauseData/duration}",
                    min: 0, step: 0.5, displayValuePrecision: 1,
                    width: "100%",
                    description: "heures"
                });

                this._oPauseDialog = new Dialog({
                    title: "Mettre en Pause l'OT",
                    contentWidth: "380px",
                    content: [
                        new VBox({ items: [
                            new Label({ text: "Durée d'intervention à enregistrer (h)", design: "Bold", required: true }),
                            this._oPauseDurationInput
                        ]}).addStyleClass("sapUiSmallMargin")
                    ],
                    beginButton: new Button({
                        text: "Confirmer Pause",
                        type: "Emphasized",
                        icon: "sap-icon://pause",
                        press: function () { that._submitPause(sel.OTNo); }
                    }),
                    endButton: new Button({ text: "Annuler", press: function () { that._oPauseDialog.close(); } })
                });
                this.getView().addDependent(this._oPauseDialog);
            }
            this._oPauseDialog.setModel(oM);
            this._oPauseDialog.open();
        },

        _submitPause: function (otNo) {
            if (typeof GMAO_MOCK === "undefined") return;
            var oM  = this._oModel;
            var dur = oM.getProperty("/pauseData/duration");
            var that = this;
            oM.setProperty("/busy", true);
            this._oPauseDialog.close();

            GMAO_MOCK.confirmWorkOrder(otNo, {
                partial:    true,
                duration:   dur,
                technician: oM.getProperty("/currentUserPersNo")
            }).then(function () {
                oM.setProperty("/busy", false);
                MessageToast.show("OT mis en pause. Confirmation partielle (PCNF) enregistrée.");
                that._loadWorkOrders();
            });
        },

        onTerminer: function () {
            var sel = this._oModel.getProperty("/selectedOT");
            if (!sel) { return; }
            this._oModel.setProperty("/terminerData", {
                description: sel.Description || "",
                headcount:   sel.Headcount   || 1,
                catalogue:   ""
            });
            this._openTerminerDialog(sel);
        },

        _openTerminerDialog: function (sel) {
            var that = this;
            var oM   = this._oModel;

            if (!this._oTerminerDialog) {
                this._oTerminerDialog = new Dialog({
                    title: "Terminer un OT",
                    contentWidth: "480px",
                    content: [
                        new VBox({ items: [
                            new Label({ text: "Description des Opérations", design: "Bold" }),
                            new TextArea({ value: "{/terminerData/description}", rows: 4, growing: true, width: "100%" }).addStyleClass("sapUiSmallMarginBottom"),

                            new Label({ text: "Nombre d'Intervenants", design: "Bold" }),
                            new StepInput({ value: "{/terminerData/headcount}", min: 1, max: 20, step: 1, width: "100%" }).addStyleClass("sapUiSmallMarginBottom"),

                            new Label({ text: "Catalogue Pannes / Causes", design: "Bold" }),
                            new Input({ value: "{/terminerData/catalogue}", placeholder: "Description libre (Phase 2 : catalogue SAP PM)", width: "100%" })
                        ]}).addStyleClass("sapUiSmallMargin")
                    ],
                    beginButton: new Button({
                        text: "Valider",
                        type: "Accept",
                        icon: "sap-icon://complete",
                        press: function () { that._submitTerminer(sel.OTNo); }
                    }),
                    endButton: new Button({ text: "Annuler", press: function () { that._oTerminerDialog.close(); } })
                });
                this.getView().addDependent(this._oTerminerDialog);
            }
            this._oTerminerDialog.setModel(oM);
            this._oTerminerDialog.open();
        },

        _submitTerminer: function (otNo) {
            if (typeof GMAO_MOCK === "undefined") return;
            var oM   = this._oModel;
            var that = this;
            oM.setProperty("/busy", true);
            this._oTerminerDialog.close();

            GMAO_MOCK.confirmWorkOrder(otNo, {
                partial:    false,
                duration:   oM.getProperty("/selectedOT/Duration") || 0,
                technician: oM.getProperty("/currentUserPersNo")
            }).then(function () {
                return GMAO_MOCK.techCloseWorkOrder(otNo);
            }).then(function () {
                oM.setProperty("/busy", false);
                MessageBox.success("OT " + otNo + " terminé et clôturé (TECO).", {
                    title: "OT Terminé",
                    onClose: function () {
                        oM.setProperty("/selectedOT", null);
                        that._loadWorkOrders();
                    }
                });
            }).catch(function (err) {
                oM.setProperty("/busy", false);
                MessageBox.error("Erreur : " + (err.message || err));
            });
        },

        onReassigner: function () {
            var sel = this._oModel.getProperty("/selectedOT");
            if (!sel) { return; }
            this._oModel.setProperty("/reassignData", { technician: "", technicianName: "", motif: "" });
            this._openReassignDialog(sel);
        },

        _openReassignDialog: function (sel) {
            var that = this;
            var oM   = this._oModel;

            if (!this._oReassignDialog) {
                var oTechSelect = new Select("reassignTechSelect", {
                    width: "100%",
                    forceSelection: false,
                    items: { path: "reassignTechs>/items", template: new Item({ key: "{reassignTechs>PersNo}", text: "{reassignTechs>Name}" }) }
                });
                this._oMotifReassign = new TextArea({
                    value: "{/reassignData/motif}",
                    placeholder: "Motif de réassignation (obligatoire — stocké dans MES uniquement, non envoyé à SAP)...",
                    rows: 4, growing: true, width: "100%"
                });

                this._oReassignDialog = new Dialog({
                    title: "Réassigner l'Ordre de Travail",
                    contentWidth: "480px",
                    content: [
                        new VBox({ items: [
                            new Label({ text: "Nouveau Technicien", design: "Bold", required: true }),
                            oTechSelect.addStyleClass("sapUiSmallMarginBottom"),
                            new Label({ text: "Motif de Réassignation", design: "Bold", required: true }),
                            this._oMotifReassign
                        ]}).addStyleClass("sapUiSmallMargin")
                    ],
                    beginButton: new Button({
                        text: "Réassigner",
                        type: "Emphasized",
                        icon: "sap-icon://employee-rejections",
                        press: function () { that._submitReassign(sel.OTNo); }
                    }),
                    endButton: new Button({ text: "Annuler", press: function () { that._oReassignDialog.close(); } })
                });
                this.getView().addDependent(this._oReassignDialog);
            }

            this._oReassignDialog.setModel(new JSONModel({ items: typeof GMAO_MOCK !== "undefined" ? GMAO_MOCK.getTechnicians() : [] }), "reassignTechs");
            this._oReassignDialog.setModel(oM);
            this._oReassignDialog.open();
        },

        _submitReassign: function (otNo) {
            if (typeof GMAO_MOCK === "undefined") return;
            var oM    = this._oModel;
            var motif = oM.getProperty("/reassignData/motif");
            var that  = this;

            var techSelect = sap.ui.getCore().byId("reassignTechSelect");
            var techKey  = techSelect ? techSelect.getSelectedKey() : "";
            var techName = techSelect && techSelect.getSelectedItem() ? techSelect.getSelectedItem().getText() : "";

            if (!techKey) { MessageToast.show("Veuillez sélectionner un technicien."); return; }
            if (!motif || motif.trim() === "") {
                this._oMotifReassign.setValueState("Error");
                this._oMotifReassign.setValueStateText("Le motif est obligatoire.");
                return;
            }
            this._oMotifReassign.setValueState("None");

            oM.setProperty("/busy", true);
            this._oReassignDialog.close();

            GMAO_MOCK.reassignWorkOrder(otNo, techKey, techName).then(function () {
                oM.setProperty("/busy", false);
                MessageToast.show("OT réassigné à " + techName + ". Motif enregistré dans MES.");
                that._loadWorkOrders();
            });
        },

        onDocuments: function () {
            if (typeof GMAO_MOCK === "undefined") return;
            var sel  = this._oModel.getProperty("/selectedOT");
            if (!sel) { return; }
            var docs = GMAO_MOCK.getDocuments(sel.OTNo);
            this._oModel.setProperty("/documents", docs);
            this._openDocumentsDialog(sel.OTNo);
        },

        _openDocumentsDialog: function (otNo) {
            var oM = this._oModel;

            if (!this._oDocsDialog) {
                this._oDocsDialog = new Dialog({
                    title: "Documents – OT " + otNo,
                    contentWidth: "560px",
                    content: [
                        new MTable({
                            items: {
                                path: "/documents",
                                template: new ColumnListItem({
                                    cells: [
                                        new Text({ text: "{DocName}" }),
                                        new Text({ text: "{DocType}" }),
                                        new Text({ text: "{Date}" })
                                    ]
                                })
                            },
                            columns: [
                                new Column({ header: new Label({ text: "Document" }) }),
                                new Column({ width: "80px", header: new Label({ text: "Type" }) }),
                                new Column({ width: "100px", header: new Label({ text: "Date" }) })
                            ],
                            noDataText: "Aucun document attaché à cet OT."
                        })
                    ],
                    endButton: new Button({ text: "Fermer", press: function () { this._oDocsDialog.close(); }.bind(this) })
                });
                this.getView().addDependent(this._oDocsDialog);
            }
            this._oDocsDialog.setTitle("Documents – OT " + otNo);
            this._oDocsDialog.setModel(oM);
            this._oDocsDialog.open();
        }
    });
});
