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

    return Controller.extend("gmao.creationavis.controller.Main", {

        onInit: function () {
            this._oModel = this.getOwnerComponent().getModel();
            this._updateSystemTime();
            this._timeInterval = setInterval(this._updateSystemTime.bind(this), 60000);
        },

        onExit: function () {
            if (this._timeInterval) { clearInterval(this._timeInterval); }
        },

        _updateSystemTime: function () {
            if (!this._oModel) { return; }
            var now = new Date();
            var pad = function (n) { return String(n).padStart(2, "0"); };
            this._oModel.setProperty("/systemDateTime",
                pad(now.getDate()) + "/" + pad(now.getMonth() + 1) + "/" + now.getFullYear() +
                " " + pad(now.getHours()) + ":" + pad(now.getMinutes()));
            this._oModel.setProperty("/systemDateTimeISO", now.toISOString());
        },

        onNavBack: function () {
            window.location.href = "../../launchpad/index.html";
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
                    this._oModel.setProperty("/funcLoc",   d.FuncLoc);
                    this._oModel.setProperty("/equipValueState", "None");
                }.bind(this),
                [
                    { label: "Équipement", path: "EqDesc"  },
                    { label: "N° SAP",     path: "EqId"    },
                    { label: "Zone",       path: "FuncLoc" }
                ]
            );
        },

        // ── Generic VH dialog ─────────────────────────────────────────────────

        _openVHDialog: function (dlgKey, title, oVHModel, fnConfirm, aColumns) {
            var that = this;

            if (this[dlgKey]) { this[dlgKey].destroy(); this[dlgKey] = null; }

            var oTable = new sap.m.Table({
                mode: "None",
                columns: aColumns.map(function (col) {
                    return new sap.m.Column({ header: new sap.m.Label({ text: col.label }) });
                }),
                items: {
                    path: "vhModel>/items",
                    template: new sap.m.ColumnListItem({
                        type: "Active",
                        cells: aColumns.map(function (col) {
                            return new sap.m.Text({ text: "{vhModel>" + col.path + "}" });
                        })
                    })
                },
                itemPress: function (oEvent) {
                    var oItem = oEvent.getParameter("listItem");
                    if (oItem) { fnConfirm(oItem.getBindingContext("vhModel")); that[dlgKey].close(); }
                }
            });
            oTable.setModel(oVHModel, "vhModel");

            this[dlgKey] = new sap.m.Dialog({
                title: title,
                contentWidth: "480px",
                contentHeight: "50%",
                content: [oTable],
                endButton: new sap.m.Button({ text: "Annuler", press: function () { that[dlgKey].close(); } })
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
            if (!oM.getProperty("/description")) {
                oM.setProperty("/descValueState", "Error"); ok = false;
            } else { oM.setProperty("/descValueState", "None"); }
            return ok;
        },

        // ── Create Avis ───────────────────────────────────────────────────────

        onCreerAvis: function () {
            if (!this._validate()) {
                MessageToast.show("Veuillez remplir tous les champs obligatoires.");
                return;
            }
            if (typeof GMAO_MOCK === "undefined") {
                MessageBox.error("Service de données indisponible. Rechargez la page.");
                return;
            }

            var oM   = this._oModel;
            var that = this;
            var arret = oM.getProperty("/arretMachine");
            var nowISO = oM.getProperty("/systemDateTimeISO") || new Date().toISOString();

            var payload = {
                Type:        oM.getProperty("/selectedAvisType") || "C1",
                Equipment:   oM.getProperty("/equipId"),
                EquipDesc:   oM.getProperty("/equipDesc"),
                FuncLoc:     oM.getProperty("/funcLoc") || "",
                Description: oM.getProperty("/description"),
                LongText:    oM.getProperty("/longText") || "",
                Requestor:   oM.getProperty("/currentUser"),
                MalfStart:   arret ? nowISO : null,
                Priority:    "1"
            };

            oM.setProperty("/busy", true);

            GMAO_MOCK.createNotification(payload).then(function (result) {
                oM.setProperty("/busy", false);
                MessageBox.success(
                    "Avis créé et transmis au superviseur.\n\nN° Avis : " + result.NotifNo,
                    { title: "Avis Créé", onClose: function () { that._resetForm(); } }
                );
            }).catch(function (err) {
                oM.setProperty("/busy", false);
                MessageBox.error("Erreur : " + (err.message || String(err)));
            });
        },

        // ── Reset / Cancel ────────────────────────────────────────────────────

        _resetForm: function () {
            var oM = this._oModel;
            oM.setProperty("/equipId",          "");
            oM.setProperty("/equipDesc",        "");
            oM.setProperty("/funcLoc",          "");
            oM.setProperty("/arretMachine",     false);
            oM.setProperty("/selectedAvisType", "C1");
            oM.setProperty("/description",      "");
            oM.setProperty("/longText",         "");
            oM.setProperty("/equipValueState",  "None");
            oM.setProperty("/descValueState",   "None");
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
