sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel"
], function (UIComponent, JSONModel) {
    "use strict";

    return UIComponent.extend("gmao.creationavis.Component", {
        metadata: { manifest: "json" },

        init: function () {
            var oModel = new JSONModel({
                site: "MSLB",
                currentUser: "OPERATEUR01",
                selectedEquipment: null,
                systemDateTime: "",
                arretMachine: false,
                selectedAvisType: "C1",
                description: "",
                longText: "",
                busy: false,
                equipmentList: []
            });
            this.setModel(oModel);

            UIComponent.prototype.init.apply(this, arguments);
        }
    });
});
