import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, Copy, Eye, EyeOff, KeyRound, ShieldAlert } from 'lucide-react';
import { Button, Modal } from '../../../components';
import { buatTautanWhatsApp } from '../../../core/utils';
import { validasiKataSandiBaruAdmin } from '../constants';

/**
 * Modal konfirmasi atur ulang kata sandi + tampilan SATU KALI sandi sementara (D-64).
 * - Ketika `sandiSementaraSekali` bernilai null: menampilkan dialog konfirmasi.
 * - Ketika `sandiSementaraSekali` terisi setelah mutasi berhasil: menampilkan sandi
 *   hanya satu kali disertai tombol salin dan peringatan agar Admin menyampaikannya
 *   lewat kontak langsung di luar sistem.
 * - Saat ditutup, parent wajib langsung mengosongkan `sandiSementaraSekali` agar
 *   tidak dapat dibuka ulang maupun tersimpan di state/log mana pun.
 */
export function ModalAturUlangSandi({
  akun,
  terbuka,
  sandiSementaraSekali = null,
  onTutup,
  onKonfirmasi,
  memuat = false,
  galatServer = '',
}) {
  const [kataSandiBaru, setKataSandiBaru] = useState('');
  const [tampilkanInputSandi, setTampilkanInputSandi] = useState(false);
  const [galatLokal, setGalatLokal] = useState('');
  const [sudahDisalin, setSudahDisalin] = useState(false);

  const sedangTampilSandi = Boolean(sandiSementaraSekali);

  useEffect(() => {
    if (!terbuka) {
      setKataSandiBaru('');
      setTampilkanInputSandi(false);
      setGalatLokal('');
      setSudahDisalin(false);
    }
  }, [terbuka]);

  const idInput = 'input-kata-sandi-baru-admin';
  const pesanGalat = galatLokal || galatServer;

  function tanganiKonfirmasi(e) {
    e?.preventDefault();
    const pesanValidasi = validasiKataSandiBaruAdmin(kataSandiBaru);
    if (pesanValidasi) {
      setGalatLokal(pesanValidasi);
      return;
    }
    setGalatLokal('');
    onKonfirmasi?.(kataSandiBaru);
  }

  async function salinSandi() {
    if (!sandiSementaraSekali || !navigator?.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(sandiSementaraSekali);
      setSudahDisalin(true);
    } catch {
      setSudahDisalin(false);
    }
  }

  const tautanWa = akun?.kontak ? buatTautanWhatsApp(akun.kontak) : null;

  if (sedangTampilSandi) {
    return (
      <Modal
        terbuka={terbuka}
        onTutup={onTutup}
        judul="Sandi Sementara (Tampil Satu Kali)"
        tombolBatal={null}
        tombolUtama={
          <Button varian="sekunder" onClick={onTutup}>
            Saya Sudah Mencatat, Tutup
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 rounded-sedang bg-oranye-100 border border-oranye-300 p-4">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-oranye-700" aria-hidden="true" />
            <div className="text-[14px] leading-[20px] text-teks-900 flex flex-col gap-1.5">
              <p className="font-semibold text-oranye-700">
                Catat sekarang — sandi ini hanya ditampilkan SATU KALI.
              </p>
              <p>
                Setelah jendela ini ditutup, sandi sementara{' '}
                <strong>tidak dapat dibuka atau dilihat ulang</strong> di mana pun pada sistem.
              </p>
              <p>
                Sampaikan sandi sementara ini kepada pengguna{' '}
                <strong>melalui kontak langsung di luar sistem</strong> (misalnya WhatsApp, telepon,
                atau tatap muka), <strong>BUKAN</strong> melalui notifikasi atau pesan di dalam
                sistem ini.
              </p>
            </div>
          </div>

          {akun ? (
            <div className="rounded-kecil bg-krem-100 px-4 py-3 text-[15px] leading-[22px] text-teks-900">
              <p className="font-semibold">{akun.nama}</p>
              <p className="text-teks-600">{akun.email}</p>
              {akun.kontak ? (
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[14px] text-teks-600 tabular-nums">
                  <span>Kontak WhatsApp: {akun.kontak}</span>
                  {tautanWa ? (
                    <a
                      href={tautanWa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-hijau-700 underline hover:text-hijau-900"
                    >
                      Buka WhatsApp
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="rounded-sedang bg-krem-100 border border-krem-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                Sandi Sementara Akun
              </span>
              <code className="text-[22px] leading-[30px] font-bold tracking-wider text-hijau-700 tabular-nums break-all select-all">
                {sandiSementaraSekali}
              </code>
            </div>

            <Button varian="garis" onClick={salinSandi}>
              {sudahDisalin ? (
                <>
                  <Check className="w-4 h-4 text-hijau-700" aria-hidden="true" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Salin Sandi</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      terbuka={terbuka}
      onTutup={memuat ? undefined : onTutup}
      judul="Konfirmasi Atur Ulang Kata Sandi"
      tombolBatal={
        <Button varian="garis" onClick={onTutup} disabled={memuat}>
          Batal
        </Button>
      }
      tombolUtama={
        <Button varian="primer" onClick={tanganiKonfirmasi} memuat={memuat}>
          <KeyRound className="w-4 h-4" aria-hidden="true" />
          <span>Atur Ulang Sandi</span>
        </Button>
      }
    >
      <form onSubmit={tanganiKonfirmasi} className="flex flex-col gap-4" noValidate>
        {akun ? (
          <div className="rounded-kecil bg-krem-100 px-4 py-3 text-[15px] leading-[22px] text-teks-900">
            <p className="font-semibold">{akun.nama}</p>
            <p className="text-teks-600">
              {akun.peran} • {akun.email}
            </p>
          </div>
        ) : null}

        <div className="flex items-start gap-3 rounded-sedang bg-oranye-100 border border-oranye-300 p-4">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-oranye-700" aria-hidden="true" />
          <p className="text-[14px] leading-[20px] text-teks-900">
            Kata sandi lama akun ini akan segera diganti. Setelah proses berhasil, sandi sementara
            akan ditampilkan <strong>hanya satu kali</strong> di layar ini untuk Anda sampaikan
            secara manual kepada pemilik akun di luar sistem (D-64).
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={idInput}
            className="text-[16px] leading-[24px] font-semibold text-teks-900"
          >
            Kata sandi baru manual (opsional)
          </label>
          <div className="relative">
            <input
              id={idInput}
              type={tampilkanInputSandi ? 'text' : 'password'}
              value={kataSandiBaru}
              disabled={memuat}
              autoComplete="new-password"
              placeholder="Kosongkan agar server membuat sandi acak 10 karakter"
              onChange={(e) => {
                setKataSandiBaru(e.target.value);
                if (galatLokal) {
                  setGalatLokal(validasiKataSandiBaruAdmin(e.target.value));
                }
              }}
              aria-invalid={Boolean(pesanGalat)}
              aria-describedby={pesanGalat ? `${idInput}-galat` : `${idInput}-bantuan`}
              className={[
                'w-full min-h-[44px] pl-3.5 pr-12 py-2 rounded-kecil bg-krem-100 text-[16px] leading-[24px]',
                'text-teks-900 placeholder:text-teks-400 border',
                'focus:outline-none focus:ring-2 focus:ring-hijau-500',
                pesanGalat ? 'border-merah-700' : 'border-krem-200',
              ].join(' ')}
            />
            <button
              type="button"
              onClick={() => setTampilkanInputSandi((v) => !v)}
              aria-label={tampilkanInputSandi ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
              className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-kecil text-teks-600 hover:text-teks-900"
            >
              {tampilkanInputSandi ? (
                <EyeOff className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Eye className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
          <p id={`${idInput}-bantuan`} className="text-[13px] leading-[18px] text-teks-600">
            Biarkan kosong untuk pembangkitan sandi acak otomatis yang aman. Bila diisi manual,
            panjang minimal 8 karakter dan maksimal 72 byte (D-24).
          </p>
          {pesanGalat ? (
            <p
              id={`${idInput}-galat`}
              role="alert"
              className="text-[14px] leading-[20px] font-medium text-merah-700"
            >
              {pesanGalat}
            </p>
          ) : null}
        </div>
      </form>
    </Modal>
  );
}
