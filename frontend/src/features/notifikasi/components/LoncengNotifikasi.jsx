import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Inbox } from 'lucide-react';
import { useHitungNotifikasi, useDaftarNotifikasi, useTandaiSatuDibaca, useTandaiSemuaDibaca } from '../hooks/useNotifikasiApi';

/**
 * Pemetaan jenis_rujukan ke rute placeholder sampai halaman sungguhan selesai di Tahap 3-5.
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
 * Klik lonceng membuka panel dropdown daftar notifikasi.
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
    // Tandai dibaca bila belum
    if (!notif.dibaca) {
      tandaiSatu(notif.id_notifikasi);
    }
    // Navigasi ke halaman rujukan bila ada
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
      {/* Tombol Lonceng */}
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

      {/* Panel Dropdown Daftar Notifikasi */}
      {panelTerbuka && (
        <div
          role="dialog"
          aria-label="Daftar notifikasi"
          className={[
            'absolute right-0 top-[calc(100%+8px)] z-50',
            'w-[360px] max-w-[calc(100vw-2rem)]',
            'bg-white rounded-besar shadow-elevasi-2 border border-krem-200',
            'flex flex-col overflow-hidden',
          ].join(' ')}
        >
          {/* Header panel */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-krem-200">
            <h2 className="text-[16px] font-bold text-teks-900">Notifikasi</h2>
            <button
              type="button"
              onClick={klikTandaiSemua}
              disabled={jumlahBelumDibaca === 0 || sedangTandaiSemua}
              className={[
                'inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-sedang',
                'text-[13px] font-semibold transition-colors',
                'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                jumlahBelumDibaca > 0 && !sedangTandaiSemua
                  ? 'text-hijau-700 hover:bg-hijau-50'
                  : 'text-teks-400 cursor-default',
              ].join(' ')}
              aria-label="Tandai semua notifikasi sebagai sudah dibaca"
            >
              <CheckCheck className="w-4 h-4" aria-hidden="true" />
              <span>Tandai semua dibaca</span>
            </button>
          </div>

          {/* Daftar notifikasi */}
          <ul
            className="flex-1 overflow-y-auto max-h-[420px] divide-y divide-krem-200"
            aria-label="Daftar notifikasi"
          >
            {sedangMuat ? (
              /* Skeleton loading */
              Array.from({ length: 3 }).map((_, i) => (
                <li key={i} className="px-4 py-3 animate-pulse flex gap-3">
                  <div className="w-2 h-2 mt-2 rounded-full bg-krem-200 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-krem-200 rounded-kecil w-5/6" />
                    <div className="h-3 bg-krem-200 rounded-kecil w-2/5" />
                  </div>
                </li>
              ))
            ) : daftarNotif.length === 0 ? (
              <li className="flex flex-col items-center justify-center gap-2 py-12 text-teks-400">
                <Inbox className="w-8 h-8" aria-hidden="true" />
                <p className="text-[14px]">Belum ada notifikasi</p>
              </li>
            ) : (
              daftarNotif.map((notif) => (
                <li key={notif.id_notifikasi}>
                  <button
                    type="button"
                    onClick={() => klikItem(notif)}
                    className={[
                      'w-full text-left px-4 py-3 flex items-start gap-3',
                      'hover:bg-krem-50 focus-visible:outline-none focus-visible:ring-2',
                      'focus-visible:ring-inset focus-visible:ring-hijau-500',
                      'transition-colors',
                      !notif.dibaca ? 'bg-hijau-50/60' : '',
                    ].join(' ')}
                    aria-label={notif.pesan}
                  >
                    {/* Titik indikator belum dibaca */}
                    <span
                      className={[
                        'w-2 h-2 rounded-full mt-1.5 shrink-0',
                        !notif.dibaca ? 'bg-oranye-500' : 'bg-transparent',
                      ].join(' ')}
                      aria-hidden="true"
                    />
                    <div className="flex-1 min-w-0">
                      <p
                        className={[
                          'text-[14px] leading-[20px]',
                          !notif.dibaca
                            ? 'font-semibold text-teks-900'
                            : 'font-normal text-teks-600',
                        ].join(' ')}
                      >
                        {notif.pesan}
                      </p>
                      <p className="text-[12px] leading-[16px] text-teks-400 mt-1">
                        {formatWaktuRelatif(notif.tanggal)}
                      </p>
                    </div>
                  </button>
                </li>
              ))
            )}
          </ul>

          {/* Footer — link lihat semua (placeholder) */}
          {daftarNotif.length > 0 && (
            <div className="border-t border-krem-200 px-4 py-2.5">
              <button
                type="button"
                onClick={() => setPanelTerbuka(false)}
                className="w-full text-center text-[13px] font-semibold text-hijau-700 hover:underline min-h-[36px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 rounded-kecil"
              >
                Lihat semua notifikasi
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
