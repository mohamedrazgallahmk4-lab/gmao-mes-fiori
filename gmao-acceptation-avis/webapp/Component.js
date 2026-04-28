sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel"
], function (UIComponent, JSONModel) {
    "use strict";

    return UIComponent.extend("gmao.acceptationavis.Component", {
        metadata: { manifest: "json" },

        init: function () {
            var oModel = new JSONModel({
                site: "MSLB",
                currentUser: "SUPERVISEUR01",
                notifications: [],
                selectedNotification: null,
                busy: false,
                nextRefreshSec: 180,
                // Approval dialog
                approvalData: {
                    equipment: null, equipDesc: "", funcLoc: "",
                    workCenter: "", workCenterDesc: "",
                    technician: "", technicianName: "",
                    orderType: "", orderTypeLabel: ""
                },
                // Rejection dialog
                rejectionMotif: "",
                // View refusal comment
                refusalComment: "",
                // Dropdowns
                equipmentList: [],
                workCenterList: [],
                technicianList: []
            });
            this.setModel(oModel);

            UIComponent.prototype.init.apply(this, arguments);
        }
    });
});
