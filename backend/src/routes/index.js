'use strict';

/**
 * src/routes/index.js
 * Penggabung rute API.
 */

const express = require('express');
const berandaRoutes = require('./beranda/berandaRoutes');
const authRoutes = require('./auth');
const profilRoutes = require('./akun/profilRoutes');
const barangRoutes = require('./barang');
const pesananRoutes = require('./pesanan');
const notifikasiRoutes = require('./notifikasi');
const dashboardRoutes = require('./dashboard');
const katalogRoutes = require('./katalog');
const verifikasiRoutes = require('./verifikasi');
const auditRoutes = require('./verifikasi/auditRoutes');
const riwayatRoutes = require('./verifikasi/riwayatRoutes');
const adminAkunRoutes = require('./akun/adminAkunRoutes');
const internalRoutes = require('./internalRoutes');

const router = express.Router();

router.use('/beranda', berandaRoutes);
router.use('/auth', authRoutes);
router.use('/profil', profilRoutes);
router.use('/barang', barangRoutes);
router.use('/pesanan', pesananRoutes);
router.use('/notifikasi', notifikasiRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/katalog', katalogRoutes);
router.use('/admin/verifikasi', verifikasiRoutes);
router.use('/admin/audit', auditRoutes);
router.use('/admin/riwayat', riwayatRoutes);
router.use('/admin/akun', adminAkunRoutes);
router.use('/internal', internalRoutes);

module.exports = router;
