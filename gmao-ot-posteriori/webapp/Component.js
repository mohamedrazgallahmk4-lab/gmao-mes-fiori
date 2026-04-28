sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel"
], function (UIComponent, JSONModel) {
    "use strict";

    return UIComponent.extend("gmao.otposteriori.Component", {
        metadata: { manifest: "json" },

        init: function () {
            var oModel = new JSONModel({
                site: "MSLB",
                currentUser: "SUPERVISEUR01",
                selectedEquipment: null,
                selectedWorkCenter: null,
                selectedTechnician: null,
                arretMachine: false,
                dateDebut: "",
                dateFin: "",
                selectedOrderType: "ZCOR",
                duration: "",
                headcount: 1,
                description: "",
                catalogue: "",
                busy: false,
                // Value help lists
                equipmentList: [],
                workCenterList: [],
                technicianList: []
            });
            this.setModel(oModel);

            UIComponent.prototype.init.apply(this, arguments);
        }
    });
});
