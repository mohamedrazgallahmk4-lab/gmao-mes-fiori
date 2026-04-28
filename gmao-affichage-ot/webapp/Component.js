sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel"
], function (UIComponent, JSONModel) {
    "use strict";

    return UIComponent.extend("gmao.affichageot.Component", {
        metadata: { manifest: "json" },

        init: function () {
            var oModel = new JSONModel({
                site: "MSLB",
                currentUser: "TECHNICIEN01",
                currentUserPersNo: "P00100",
                currentUserName: "Jean Dupont",
                workOrders: [],
                selectedOT: null,
                filterMyOTs: false,
                busy: false,
                // Dialogs
                pauseData:    { duration: 0 },
                terminerData: { description: "", headcount: 1, catalogue: "" },
                reassignData: { technician: "", technicianName: "", motif: "" },
                documents: [],
                technicianList: []
            });
            this.setModel(oModel);

            UIComponent.prototype.init.apply(this, arguments);
        }
    });
});
