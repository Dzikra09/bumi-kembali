import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Inbox, X } from 'lucide-react';
import {
  useDaftarNotifikasi,
  useHitungNotifikasi,
  useTandaiSatuDibaca,
  useTandaiSemuaDibaca,
} from '../hooks/useNotifikasiApi';

/**
 * Pemetaan jenis_rujukan ke rute aplikasi per peran.
 * System_Design.md Bagian 7.1 — rujukan: Transaksi, Barang, Akun.
 */
function ruteRujukan(jenis, id) {
  if (!jenis || !id) return null;
  switch (jenis) {
    case 'Transaksi': return `/pesanan/${id}`;
    case 'Barang':    return `/barang/${id}`;
    case 'Akun':      return '/profil';
    default:          return null;
  }
}

/** Format waktu relatif pendek dalam Bahasa Indonesia. */
function formatWaktuRelatif(tanggal) {
  const detikLalu = Math.floor((Date.now() - new Date(tanggal).getTime()) / 1000);
  if (detikLalu < 60) return 'Baru saja';
  if (detikLalu < 3600) return `${Math.floor(detikLalu / 60)} mnt lalu`;
  if (detikLalu < 86400) return `${Math.floor(detikLalu / 3600)} jam lalu`;
  return `${Math.floor(detikLalu / 86400)} hari lalu`;
}

/**
 * LoncengNotifikasi — ikon lonceng dengan badge hitungan belum dibaca di navigasi.
 * - Pada ponsel (< tablet / < 768px): membuka tampilan penuh layar (full-screen sheet)
 *   mengikuti pola Modal penuh layar Design_System.md Bagian 8.
 * - Mulai tablet (>= 768px): membuka popover dropdown di bawah ikon lonceng.
 * - Seluruh target sentuh memenuhi tinggi minimal 44px.
 * Hanya dirender untuk Pemasok dan Penerima (Admin tidak menerima notifikasi — D-12).
 */
export function LoncengNotifikasi() {
  const [panelTerbuka, setPanelTerbuka] = useState(false);
  const refPanel = useRef(null);
  const navigate = useNavigate();

  const { data: dataHitung } = useHitungNotifikasi();
  const jumlahBelumDibaca = dataHitung?.belum_dibaca ?? 0;

  const { data: dataDaftar, isLoading: sedangMuat } = useDaftarNotifikasi(panelTerbuka);
  const daftarNotif = dataDaftar?.data ?? [];

  const { mutate: tandaiSatu } = useTandaiSatuDibaca();
  const { mutate: tandaiSemua, isPending: sedangTandaiSemua } = useTandaiSemuaDibaca();

  // Tutup panel saat klik di luar
  useEffect(() => {
    if (!panelTerbuka) return undefined;
    function tanganiKlikLuar(e) {
      if (refPanel.current && !refPanel.current.contains(e.target)) {
        setPanelTerbuka(false);
      }
    }
    document.addEventListener('mousedown', tanganiKlikLuar);
    return () => document.removeEventListener('mousedown', tanganiKlikLuar);
  }, [panelTerbuka]);

  // Tutup panel saat Escape
  useEffect(() => {
    if (!panelTerbuka) return undefined;
    function tanganiEscape(e) {
      if (e.key === 'Escape') setPanelTerbuka(false);
    }
    document.addEventListener('keydown', tanganiEscape);
    return () => document.removeEventListener('keydown', tanganiEscape);
  }, [panelTerbuka]);

  function klikItem(notif) {
    if (!notif.dibaca) {
      tandaiSatu(notif.id_notifikasi);
    }
    const rute = ruteRujukan(notif.jenis_rujukan, notif.id_rujukan);
    if (rute) {
      navigate(rute);
    }
    setPanelTerbuka(false);
  }

  function klikTandaiSemua() {
    if (jumlahBelumDibaca === 0 || sedangTandaiSemua) return;
    tandaiSemua();
  }

  return (
    <div ref={refPanel} className="relative">
      {/* Tombol Lonceng — selalu >= 44x44px dan di luar menu hamburger */}
      <button
        type="button"
        aria-label={
          jumlahBelumDibaca > 0
            ? `Notifikasi — ${jumlahBelumDibaca} belum dibaca`
            : 'Notifikasi'
        }
        aria-expanded={panelTerbuka}
        aria-haspopup="dialog"
        onClick={() => setPanelTerbuka((v) => !v)}
        className="relative inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-sedang bg-krem-100 text-teks-600 hover:bg-krem-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 transition-colors"
      >
        <Bell className="w-5 h-5" aria-hidden="true" />

        {/* Badge hitungan belum dibaca — oranye, maks tampil "9+" */}
        {jumlahBelumDibaca > 0 && (
          <span
            aria-hidden="true"
            className={[
              'absolute top-1.5 right-1.5 inline-flex items-center justify-center',
              'min-w-[18px] h-[18px] px-1 rounded-full',
              'bg-oranye-500 text-white text-[11px] font-bold leading-none',
              'pointer-events-none',
            ].join(' ')}
          >
            {jumlahBelumDibaca > 9 ? '9+' : jumlahBelumDibaca}
          </span>
        )}
      </button>

      {/* Panel Notifikasi: Full-screen sheet di ponsel (< tablet), Popover mulai tablet (>= 768px) */}
      {panelTerbuka && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Daftar notifikasi"
          className={[
            'fixed inset-0 z-50 w-full h-full bg-white flex flex-col overflow-hidden',
            'tablet:inset-auto tablet:absolute tablet:right-0 tablet:top-[calc(100%+8px)]',
            'tablet:w-[380px] tablet:h-auto tablet:max-h-[80vh]',
            'tablet:rounded-besar tablet:shadow-elevasi-1 tablet:border tablet:border-krem-200',
          ].join(' ')}
        >
          {/* Header panel */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-krem-200 bg-krem-50 tablet:bg-white">
            <h2 className="text-[18px] tablet:text-[16px] font-bold text-teks-900">
              Notifikasi
            </h2>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={klikTandaiSemua}
                disabled={jumlahBelumDibaca === 0 || sedangTandaiSemua}
                className={[
                  'inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-sedang',
                  'text-[14px] font-semibold transition-colors',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                  jumlahBelumDibaca > 0 && !sedangTandaiSemua
                    ? 'text-hijau-700 hover:bg-hijau-50'
                    : 'text-teks-400 cursor-default',
                ].join(' ')}
                aria-label="Tandai semua notifikasi sebagai sudah dibaca"
              >
                <CheckCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Tandai dibaca</span>
              </button>

              <button
                type="button"
                onClick={() => setPanelTerbuka(false)}
                aria-label="Tutup daftar notifikasi"
                className="tablet:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-sedang text-teks-600 hover:bg-krem-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Daftar notifikasi */}
          <ul
            className="flex-1 overflow-y-auto tablet:max-h-[420px] divide-y divide-krem-200"
            aria-label="Daftar notifikasi"
          >
            {sedangMuat ? (
              Array.from({ length: 3 }).map((_, i) => (
                <li key={i} className="px-4 py-4 animate-pulse flex gap-3">
                  <div className="w-2 h-2 mt-2 rounded-full bg-krem-200 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-krem-200 rounded-kecil w-5/6" />
                    <div className="h-3 bg-krem-200 rounded-kecil w-2/5" />
                  </div>
                </li>
              ))
            ) : daftarNotif.length === 0 ? (
              <li className="flex flex-col items-center justify-center gap-2 py-16 text-teks-400">
                <Inbox className="w-8 h-8" aria-hidden="true" />
                <p className="text-[16px]">Belum ada notifikasi</p>
              </li>
            ) : (
              daftarNotif.map((notif) => (
                <li key={notif.id_notifikasi}>
                  <button
                    type="button"
                    onClick={() => klikItem(notif)}
                    className={[
                      'w-full min-h-[44px] text-left px-4 py-3.5 flex items-start gap-3',
                      'hover:bg-krem-50 focus-visible:outline-none focus-visible:ring-2',
                      'focus-visible:ring-inset focus-visible:ring-hijau-500',
                      'transition-colors',
                      !notif.dibaca ? 'bg-hijau-50/60' : '',
                    ].join(' ')}
                    aria-label={notif.pesan}
                  >
                    <span
                      className={[
                        'w-2.5 h-2.5 rounded-full mt-1.5 shrink-0',
                        !notif.dibaca ? 'bg-oranye-500' : 'bg-transparent',
                      ].join(' ')}
                      aria-hidden="true"
                    />
                    <div className="flex-1 min-w-0">
                      <p
                        className={[
                          'text-[16px] tablet:text-[14px] leading-[22px] tablet:leading-[20px]',
                          !notif.dibaca
                            ? 'font-semibold text-teks-900'
                            : 'font-normal text-teks-600',
                        ].join(' ')}
                      >
                        {notif.pesan}
                      </p>
                      <p className="text-[13px] tablet:text-[12px] leading-[18px] tablet:leading-[16px] text-teks-400 mt-1">
                        {formatWaktuRelatif(notif.tanggal)}
                      </p>
                    </div>
                  </button>
                </li>
              ))
            )}
          </ul>

          {/* Footer panel — target sentuh >= 44px */}
          <div className="border-t border-krem-200 px-4 py-2.5 bg-krem-50 tablet:bg-white">
            <button
              type="button"
              onClick={() => setPanelTerbuka(false)}
              className="w-full inline-flex items-center justify-center min-h-[44px] text-[15px] tablet:text-[14px] font-semibold text-hijau-700 hover:bg-krem-100 rounded-sedang focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
            >
              Tutup Notifikasi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
