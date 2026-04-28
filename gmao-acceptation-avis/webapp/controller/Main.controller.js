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
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], function (Controller, JSONModel, MessageBox, MessageToast, Dialog, Button, VBox, Label,
             Input, TextArea, Select, Text, Item, Filter, FilterOperator) {
    "use strict";

    (function () {
        if (typeof GMAO_MOCK === "undefined") {
            var s = document.createElement("script");
            s.src = window.location.origin + "/webapp/model/MockData.js?v=" + Date.now();
            document.head.appendChild(s);
        }
    }());

    return Controller.extend("gmao.acceptationavis.controller.Main", {

        onInit: function () {
            this._oModel = this.getOwnerComponent().getModel();
            var that = this;
            var attempts = 0;
            var waitForMock = function () {
                attempts++;
                if (typeof GMAO_MOCK !== "undefined") {
                    that._loadNotifications();
                    that._startAutoRefresh();
                } else if (attempts < 30) {
                    setTimeout(waitForMock, 300);
                } else {
                    MessageToast.show("Erreur: impossible de charger les données mock.");
                }
            };
            setTimeout(waitForMock, 400);
        },

        onExit: function () {
            if (this._refreshInterval)  { clearInterval(this._refreshInterval);  }
            if (this._countdownInterval){ clearInterval(this._countdownInterval); }
        },

        onNavBack: function () { window.location.href = "../../launchpad/index.html"; },

        _startAutoRefresh: function () {
            var that = this;
            var REFRESH_SEC = 180;
            this._oModel.setProperty("/nextRefreshSec", REFRESH_SEC);

            this._refreshInterval = setInterval(function () {
                that._loadNotifications();
                that._oModel.setProperty("/nextRefreshSec", REFRESH_SEC);
            }, REFRESH_SEC * 1000);

            this._countdownInterval = setInterval(function () {
                var cur = that._oModel.getProperty("/nextRefreshSec");
                if (cur > 0) { that._oModel.setProperty("/nextRefreshSec", cur - 1); }
            }, 1000);
        },

        _loadNotifications: function () {
            if (typeof GMAO_MOCK === "undefined") return;
            var oM = this._oModel;
            oM.setProperty("/busy", true);
            var that = this;
            setTimeout(function () {
                var all = GMAO_MOCK.getNotifications().filter(function (n) {
                    return n.SapStatus !== "CLSD" || n.MesStatus === "Refusée";
                });
                oM.setProperty("/notifications", all);
                oM.setProperty("/busy", false);
                var sel = oM.getProperty("/selectedNotification");
                if (sel) {
                    var still = all.find(function (n) { return n.NotifNo === sel.NotifNo; });
                    oM.setProperty("/selectedNotification", still || null);
                }
            }, 300);
        },

        onManualRefresh: function () {
            this._loadNotifications();
            this._oModel.setProperty("/nextRefreshSec", 180);
            MessageToast.show("Liste actualisée.");
        },

        onNotificationSelect: function (oEvent) {
            var oItem = oEvent.getParameter("listItem");
            var oCtx  = oItem.getBindingContext();
            this._oModel.setProperty("/selectedNotification", oCtx.getObject());
        },

        onSearchNotif: function (oEvent) {
            var sVal  = oEvent.getParameter("query") || "";
            var oTable = this.byId("notifTable");
            var oBinding = oTable.getBinding("items");
            if (sVal) {
                oBinding.filter([new Filter([
                    new Filter("EquipDesc",   FilterOperator.Contains, sVal),
                    new Filter("Description", FilterOperator.Contains, sVal),
                    new Filter("NotifNo",     FilterOperator.Contains, sVal)
                ], false)]);
            } else {
                oBinding.filter([]);
            }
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

        onApprouverDemande: function () {
            if (typeof GMAO_MOCK === "undefined") { MessageToast.show("Données non disponibles"); return; }
            var sel = this._oModel.getProperty("/selectedNotification");
            if (!sel) { return; }

            var orderType      = GMAO_MOCK.getOrderTypeFromNotif(sel.Type);
            var orderTypeLabel = GMAO_MOCK.getOrderTypeLabel(orderType);

            this._oModel.setProperty("/approvalData", {
                notifNo:        sel.NotifNo,
                equipId:        sel.Equipment,
                equipDesc:      sel.EquipDesc,
                funcLoc:        sel.FuncLoc,
                workCenter:     "",
                workCenterDesc: "",
                technician:     "",
                technicianName: "",
                orderType:      orderType,
                orderTypeLabel: orderTypeLabel
            });

            this._openApprovalDialog();
        },

        _openApprovalDialog: function () {
            var that = this;
            var oM   = this._oModel;

            if (!this._oApprovalDialog) {
                var oTechSelect = new Select("approvalTechSelect", {
                    width: "100%",
                    forceSelection: false,
                    items: { path: "approvalTechs>/items", template: new Item({ key: "{approvalTechs>PersNo}", text: "{approvalTechs>Name}" }) }
                });

                this._oApprovalDialog = new Dialog({
                    title: "Approuver la Demande",
                    contentWidth: "480px",
                    content: [
                        new VBox({ items: [
                            new Label({ text: "Poste Technique", design: "Bold" }),
                            new Input({ value: "{/approvalData/funcLoc}", editable: false }).addStyleClass("sapUiSmallMarginBottom"),

                            new Label({ text: "Équipement", design: "Bold" }),
                            new Input({ value: "{/approvalData/equipDesc}" }).addStyleClass("sapUiSmallMarginBottom"),

                            new Label({ text: "Poste de Travail", design: "Bold" }),
                            new Input({ value: "{/approvalData/workCenterDesc}", placeholder: "Saisir le poste de travail" }).addStyleClass("sapUiSmallMarginBottom"),

                            new Label({ text: "Technicien", design: "Bold", required: true }),
                            oTechSelect.addStyleClass("sapUiSmallMarginBottom"),

                            new Label({ text: "Type d'Ordre (dérivé)", design: "Bold" }),
                            new Input({ value: "{/approvalData/orderTypeLabel}", editable: false })
                        ]}).addStyleClass("sapUiSmallMargin")
                    ],
                    beginButton: new Button({
                        text: "Approuver",
                        type: "Accept",
                        icon: "sap-icon://accept",
                        press: function () { that._submitApproval(); }
                    }),
                    endButton: new Button({
                        text: "Annuler",
                        type: "Default",
                        press: function () { that._oApprovalDialog.close(); }
                    })
                });
                this.getView().addDependent(this._oApprovalDialog);
            }

            var oTechModel = new JSONModel({ items: GMAO_MOCK.getTechnicians() });
            this._oApprovalDialog.setModel(oTechModel, "approvalTechs");
            this._oApprovalDialog.setModel(oM);
            this._oApprovalDialog.open();
        },

        _submitApproval: function () {
            if (typeof GMAO_MOCK === "undefined") return;
            var oM   = this._oModel;
            var data = oM.getProperty("/approvalData");
            var that = this;

            var techSelect = sap.ui.getCore().byId("approvalTechSelect");
            var techKey  = techSelect ? techSelect.getSelectedKey() : "";
            var techName = techSelect ? techSelect.getSelectedItem() && techSelect.getSelectedItem().getText() : "";

            if (!techKey) {
                MessageToast.show("Veuillez sélectionner un technicien.");
                return;
            }

            oM.setProperty("/busy", true);
            this._oApprovalDialog.close();

            GMAO_MOCK.createWorkOrder({
                Type:          data.orderType,
                Equipment:     data.equipId,
                EquipDesc:     data.equipDesc,
                FuncLoc:       data.funcLoc,
                WorkCenter:    data.workCenter,
                Technician:    techKey,
                TechnicianName:techName,
                Description:   oM.getProperty("/selectedNotification/Description"),
                NotifNo:       data.notifNo
            }).then(function (r) {
                return GMAO_MOCK.releaseWorkOrder(r.OTNo).then(function () {
                    return GMAO_MOCK.approveNotification(data.notifNo, r.OTNo).then(function () {
                        oM.setProperty("/busy", false);
                        MessageBox.success("Demande approuvée ! OT créé et lancé.\n\nN° OT : " + r.OTNo, {
                            title: "Approbation Réussie",
                            onClose: function () { that._loadNotifications(); }
                        });
                    });
                });
            }).catch(function (err) {
                oM.setProperty("/busy", false);
                MessageBox.error("Erreur lors de l'approbation : " + (err.message || err));
            });
        },

        onRefuserDemande: function () {
            var sel = this._oModel.getProperty("/selectedNotification");
            if (!sel) { return; }
            this._oModel.setProperty("/rejectionMotif", "");
            this._openRejectionDialog();
        },

        _openRejectionDialog: function () {
            var that = this;
            var oM   = this._oModel;

            if (!this._oRejectionDialog) {
                this._oMotifArea = new TextArea("rejectionMotifArea", {
                    value: "{/rejectionMotif}",
                    placeholder: "Saisir obligatoirement le motif de refus (sera enregistré dans SAP)...",
                    rows: 5,
                    growing: true,
                    width: "100%"
                });

                this._oRejectionDialog = new Dialog({
                    title: "Refuser la Demande",
                    contentWidth: "480px",
                    content: [
                        new VBox({ items: [
                            new Label({ text: "Motif de Refus", design: "Bold", required: true }),
                            this._oMotifArea
                        ]}).addStyleClass("sapUiSmallMargin")
                    ],
                    beginButton: new Button({
                        text: "Refuser",
                        type: "Reject",
                        icon: "sap-icon://decline",
                        press: function () { that._submitRejection(); }
                    }),
                    endButton: new Button({
                        text: "Annuler",
                        press: function () { that._oRejectionDialog.close(); }
                    })
                });
                this.getView().addDependent(this._oRejectionDialog);
            }
            this._oRejectionDialog.setModel(oM);
            this._oRejectionDialog.open();
        },

        _submitRejection: function () {
            if (typeof GMAO_MOCK === "undefined") return;
            var oM    = this._oModel;
            var motif = oM.getProperty("/rejectionMotif");
            var sel   = oM.getProperty("/selectedNotification");
            var that  = this;

            if (!motif || motif.trim() === "") {
                this._oMotifArea.setValueState("Error");
                this._oMotifArea.setValueStateText("Le motif de refus est obligatoire.");
                return;
            }
            this._oMotifArea.setValueState("None");

            oM.setProperty("/busy", true);
            this._oRejectionDialog.close();

            GMAO_MOCK.rejectNotification(sel.NotifNo, motif).then(function () {
                oM.setProperty("/busy", false);
                MessageToast.show("Demande refusée. Motif enregistré dans le texte long SAP.");
                oM.setProperty("/selectedNotification", null);
                that._loadNotifications();
            }).catch(function (err) {
                oM.setProperty("/busy", false);
                MessageBox.error("Erreur : " + (err.message || err));
            });
        },

        onViewRefusalComment: function () {
            var sel = this._oModel.getProperty("/selectedNotification");
            if (!sel) { return; }
            MessageBox.information(
                sel.LongText || "Aucun commentaire de refus enregistré.",
                { title: "Commentaire de Refus – Avis " + sel.NotifNo }
            );
        }
    });
});
