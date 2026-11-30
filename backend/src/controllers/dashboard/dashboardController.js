'use strict';

/**
 * src/controllers/dashboard/dashboardController.js
 * Handler HTTP tipis untuk endpoint dashboard.
 */

const svc = require('../../services/dashboard/dashboardService');
const { kirimSukses } = require('../../utils/respons');

async function ambilDashboardPemasok(req, res, next) {
    try {
        const data = await svc.ambilDashboardPemasok(req.akun, req.query);
        kirimSukses(res, data);
    } catch (err) {
        next(err);
    }
}

async function ambilDashboardPenerima(req, res, next) {
    try {
        const data = await svc.ambilDashboardPenerima(req.akun, req.query);
        kirimSukses(res, data);
    } catch (err) {
        next(err);
    }
}

async function ambilDashboardAdmin(_req, res, next) {
    try {
        const data = await svc.ambilDashboardAdmin();
        kirimSukses(res, data);
    } catch (err) {
        next(err);
    }
}

module.exports = {
    ambilDashboardPemasok,
    ambilDashboardPenerima,
    ambilDashboardAdmin,
};
