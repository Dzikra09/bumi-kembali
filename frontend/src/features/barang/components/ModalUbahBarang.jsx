import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { Button, Modal, useToast } from '../../../components';
import { InputField } from '../../auth';
import {
  OPSI_ASAL_SISA,
  OPSI_KATEGORI,
  hitungPeruntukanBawaan,
  opsiPeruntukanDiizinkan,
} from '../constants';
import {
  ambilPesanGalatBarang,
  useDetailBarang,
  usePerbaruiBarang,
} from '../hooks/useBarangApi';
import { tanggalHariIniWib } from '../utils/waktuWib';
import { DateTimeWibField } from './DateTimeWibField';
import { UnggahFotoBarangField } from './UnggahFotoBarangField';

/**
 * Modal ubah data barang milik Pemasok sesuai aturan BR-21 (System_Design.md Bag. 5 & 6.6).
 * - Perubahan kritis pada Sayur Buah Daun / Makanan Kering mengembalikan status ke Menunggu Verifikasi.
 * - Perubahan kritis pada Sisa Masakan tidak diizinkan (kolom kritis dikunci).
 */
export function ModalUbahBarang({
  barang,
  terbuka,
  onTutup,
  bolehSisaMasakan = false,
}) {
  const { tampilkanToast } = useToast();
  const idBarang = barang?.id_barang;
  const { data: detail, isLoading: sedangMemuatDetail } = useDetailBarang(
    idBarang,
    terbuka && Boolean(idBarang)
  );
  const mutasiUbah = usePerbaruiBarang();

  const sumber = detail || barang;
  const adalahSisaMasakan = sumber?.kategori === 'Sisa Masakan';

  const [namaBarang, setNamaBarang] = useState('');
  const [kategori, setKategori] = useState('Sayur Buah Daun');
  const [asalSisa, setAsalSisa] = useState('Belum Disajikan');
  const [peruntukan, setPeruntukan] = useState('Pakan atau Kompos');
  const [jumlahAwal, setJumlahAwal] = useState('');
  const [jamMulai, setJamMulai] = useState('');
  const [jamSelesai, setJamSelesai] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [kondisi, setKondisi] = useState('');
  const [gantiFoto, setGantiFoto] = useState(false);
  const [daftarFotoBaru, setDaftarFotoBaru] = useState([]);
  const [galatKolom, setGalatKolom] = useState({});

  useEffect(() => {
    if (!terbuka || !sumber) return;
    setNamaBarang(sumber.nama_barang || '');
    setKategori(sumber.kategori || 'Sayur Buah Daun');
    setAsalSisa(sumber.asal_sisa || 'Belum Disajikan');
    setPeruntukan(
      sumber.peruntukan ||
        hitungPeruntukanBawaan(sumber.kategori, sumber.asal_sisa)
    );
    setJumlahAwal(
      sumber.jumlah_awal !== undefined && sumber.jumlah_awal !== null
        ? String(sumber.jumlah_awal)
        : ''
    );
    setJamMulai(sumber.jam_ambil_mulai || '');
    setJamSelesai(sumber.jam_ambil_selesai || '');
    setDeskripsi(sumber.deskripsi || '');
    setKondisi(sumber.kondisi || '');
    setGantiFoto(false);
    setDaftarFotoBaru([]);
    setGalatKolom({});
  }, [terbuka, sumber?.id_barang, detail]);

  const kategoriTersedia = useMemo(
    () =>
      OPSI_KATEGORI.filter((k) => {
        if (k.nilai === 'Sisa Masakan') {
          return bolehSisaMasakan || sumber?.kategori === 'Sisa Masakan';
        }
        return true;
      }),
    [bolehSisaMasakan, sumber?.kategori]
  );

  const daftarPeruntukan = useMemo(
    () => opsiPeruntukanDiizinkan(kategori, asalSisa),
    [kategori, asalSisa]
  );

  const adaPerubahanKritis = useMemo(() => {
    if (!sumber || adalahSisaMasakan) return false;
    const jumlahAngka = Number(jumlahAwal);
    return (
      (gantiFoto && daftarFotoBaru.length > 0) ||
      namaBarang.trim() !== (sumber.nama_barang || '') ||
      kategori !== sumber.kategori ||
      asalSisa !== (sumber.asal_sisa || 'Belum Disajikan') ||
      peruntukan !== sumber.peruntukan ||
      (Number.isFinite(jumlahAngka) && jumlahAngka > Number(sumber.jumlah_awal))
    );
  }, [
    sumber,
    adalahSisaMasakan,
    gantiFoto,
    daftarFotoBaru.length,
    namaBarang,
    kategori,
    asalSisa,
    peruntukan,
    jumlahAwal,
  ]);

  function ubahKategori(kategoriBaru) {
    setKategori(kategoriBaru);
    const asalBerikut =
      kategoriBaru === 'Sisa Masakan' ? 'Belum Disajikan' : asalSisa;
    if (kategoriBaru === 'Sisa Masakan') {
      setAsalSisa('Belum Disajikan');
    }
    setPeruntukan(hitungPeruntukanBawaan(kategoriBaru, asalBerikut));
    setGalatKolom((p) => ({ ...p, kategori: undefined, peruntukan: undefined }));
  }

  function ubahAsalSisa(asalBaru) {
    setAsalSisa(asalBaru);
    setPeruntukan(hitungPeruntukanBawaan(kategori, asalBaru));
    setGalatKolom((p) => ({ ...p, asal_sisa: undefined, peruntukan: undefined }));
  }

  function tanganiSimpan(e) {
    e.preventDefault();
    if (!sumber) return;

    const galat = {};
    if (!namaBarang.trim()) {
      galat.nama_barang = 'Nama barang wajib diisi.';
    }

    const jumlahAngka = Number(String(jumlahAwal).replace(',', '.'));
    if (!Number.isFinite(jumlahAngka) || jumlahAngka <= 0) {
      galat.jumlah_awal = 'Jumlah harus berupa angka lebih dari 0 kg.';
    } else if (!/^\d+(?:\.\d{1,2})?$/.test(String(jumlahAwal).trim().replace(',', '.'))) {
      galat.jumlah_awal = 'Jumlah maksimal 2 angka desimal.';
    } else if (adalahSisaMasakan && jumlahAngka > Number(sumber.jumlah_awal)) {
      galat.jumlah_awal =
        'Kategori Sisa Masakan tidak mengizinkan menaikkan jumlah awal.';
    }

    if (!jamMulai) {
      galat.jam_ambil_mulai = 'Jam ambil mulai wajib diisi (format 24 jam WIB).';
    }
    if (!jamSelesai) {
      galat.jam_ambil_selesai = 'Jam ambil selesai wajib diisi (format 24 jam WIB).';
    } else if (jamMulai && new Date(jamSelesai).getTime() <= new Date(jamMulai).getTime()) {
      galat.jam_ambil_selesai = 'Jam ambil selesai harus setelah jam mulai.';
    }

    if (gantiFoto && daftarFotoBaru.length === 0) {
      galat.foto = 'Unggah 1-3 foto baru atau matikan pilihan ganti foto.';
    }

    if (Object.keys(galat).length > 0) {
      setGalatKolom(galat);
      tampilkanToast('Periksa kembali kolom yang ditandai.', 'galat');
      return;
    }

    const perubahan = {};
    if (!adalahSisaMasakan) {
      if (namaBarang.trim() !== sumber.nama_barang) {
        perubahan.nama_barang = namaBarang.trim();
      }
      if (kategori !== sumber.kategori) {
        perubahan.kategori = kategori;
      }
      if (asalSisa !== (sumber.asal_sisa || 'Belum Disajikan')) {
        perubahan.asal_sisa = asalSisa;
      }
      if (peruntukan !== sumber.peruntukan) {
        perubahan.peruntukan = peruntukan;
      }
    }

    if (jumlahAngka !== Number(sumber.jumlah_awal)) {
      perubahan.jumlah_awal = jumlahAngka;
    }

    const mulaiLamaMs = new Date(sumber.jam_ambil_mulai).getTime();
    const selesaiLamaMs = new Date(sumber.jam_ambil_selesai).getTime();
    if (new Date(jamMulai).getTime() !== mulaiLamaMs) {
      perubahan.jam_ambil_mulai = jamMulai;
    }
    if (new Date(jamSelesai).getTime() !== selesaiLamaMs) {
      perubahan.jam_ambil_selesai = jamSelesai;
    }

    if ((deskripsi || '') !== (sumber.deskripsi || '')) {
      perubahan.deskripsi = deskripsi.trim();
    }
    if ((kondisi || '') !== (sumber.kondisi || '')) {
      perubahan.kondisi = kondisi.trim();
    }

    const adaFotoBaru = !adalahSisaMasakan && gantiFoto && daftarFotoBaru.length > 0;
    if (Object.keys(perubahan).length === 0 && !adaFotoBaru) {
      tampilkanToast('Tidak ada perubahan yang perlu disimpan.', 'info');
      onTutup();
      return;
    }

    let payload = perubahan;
    if (adaFotoBaru) {
      const fd = new FormData();
      for (const [k, v] of Object.entries(perubahan)) {
        fd.append(k, String(v));
      }
      for (const item of daftarFotoBaru) {
        fd.append('foto', item.file);
      }
      payload = fd;
    }

    mutasiUbah.mutate(
      { idBarang: sumber.id_barang, payload },
      {
        onSuccess: (hasil) => {
          tampilkanToast(
            hasil.status === 'Menunggu Verifikasi'
              ? 'Perubahan disimpan. Barang masuk kembali ke antrean Menunggu Verifikasi (BR-21).'
              : 'Data barang berhasil diperbarui.',
            'sukses'
          );
          onTutup();
        },
        onError: (err) => {
          const info = ambilPesanGalatBarang(err);
          if (Object.keys(info.detailMap).length > 0) {
            setGalatKolom(info.detailMap);
          }
          tampilkanToast(info.pesan, 'galat');
        },
      }
    );
  }

  const kelasSelect =
    'w-full min-h-[44px] px-3.5 py-2.5 rounded-kecil bg-krem-100 text-[16px] leading-[24px] text-teks-900 border border-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 disabled:opacity-60 disabled:cursor-not-allowed';

  return (
    <Modal
      terbuka={terbuka}
      onTutup={mutasiUbah.isPending ? undefined : onTutup}
      judul={`Ubah Barang (${sumber?.id_barang || ''})`}
      tombolBatal={
        <Button varian="garis" onClick={onTutup} disabled={mutasiUbah.isPending}>
          Batal
        </Button>
      }
      tombolUtama={
        <Button
          type="submit"
          form="form-ubah-barang"
          varian="primer"
          memuat={mutasiUbah.isPending}
          disabled={sedangMemuatDetail}
        >
          Simpan Perubahan
        </Button>
      }
    >
      {sedangMemuatDetail && !detail ? (
        <p className="text-[16px] text-teks-600">Memuat rincian barang...</p>
      ) : (
        <form id="form-ubah-barang" onSubmit={tanganiSimpan} noValidate className="flex flex-col gap-4">
          {adalahSisaMasakan ? (
            <div className="flex items-start gap-2.5 rounded-sedang bg-krem-100 border border-krem-200 p-3.5 text-[14px] leading-[20px] text-teks-600">
              <Info className="w-5 h-5 text-hijau-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Untuk kategori <strong>Sisa Masakan</strong>, perubahan kritis (foto, nama,
                kategori, peruntukan, asal sisa, dan kenaikan jumlah) tidak diizinkan (BR-21).
                Anda hanya dapat mengurangi jumlah, menyesuaikan jam ambil, atau mengubah catatan
                deskripsi/kondisi.
              </span>
            </div>
          ) : adaPerubahanKritis ? (
            <div className="flex items-start gap-2.5 rounded-sedang bg-oranye-100 border border-oranye-300 p-3.5 text-[14px] leading-[20px] text-oranye-700">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Perubahan pada foto, nama, kategori, peruntukan, asal sisa, atau kenaikan jumlah
                akan mengembalikan status barang ke <strong>Menunggu Verifikasi</strong> (BR-21).
              </span>
            </div>
          ) : null}

          <InputField
            id="ubah-nama-barang"
            name="nama_barang"
            label="Nama Barang Singkat"
            value={namaBarang}
            onChange={(e) => {
              setNamaBarang(e.target.value);
              setGalatKolom((p) => ({ ...p, nama_barang: undefined }));
            }}
            wajib
            disabled={adalahSisaMasakan || mutasiUbah.isPending}
            galat={galatKolom.nama_barang}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ubah-kategori" className="text-[16px] font-medium text-teks-900">
                Kategori
              </label>
              <select
                id="ubah-kategori"
                value={kategori}
                onChange={(e) => ubahKategori(e.target.value)}
                disabled={adalahSisaMasakan || mutasiUbah.isPending}
                className={kelasSelect}
              >
                {kategoriTersedia.map((k) => (
                  <option key={k.nilai} value={k.nilai}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>

            <InputField
              id="ubah-jumlah"
              name="jumlah_awal"
              type="number"
              label="Jumlah Awal (kg)"
              value={jumlahAwal}
              onChange={(e) => {
                setJumlahAwal(e.target.value);
                setGalatKolom((p) => ({ ...p, jumlah_awal: undefined }));
              }}
              wajib
              disabled={mutasiUbah.isPending}
              galat={galatKolom.jumlah_awal}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ubah-asal" className="text-[16px] font-medium text-teks-900">
                Asal Sisa
              </label>
              <select
                id="ubah-asal"
                value={asalSisa}
                onChange={(e) => ubahAsalSisa(e.target.value)}
                disabled={adalahSisaMasakan || mutasiUbah.isPending}
                className={kelasSelect}
              >
                {OPSI_ASAL_SISA.map((o) => (
                  <option key={o.nilai} value={o.nilai}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="ubah-peruntukan" className="text-[16px] font-medium text-teks-900">
                Peruntukan (BR-02)
              </label>
              <select
                id="ubah-peruntukan"
                value={peruntukan}
                onChange={(e) => setPeruntukan(e.target.value)}
                disabled={
                  adalahSisaMasakan ||
                  asalSisa === 'Sisa dari Konsumen' ||
                  mutasiUbah.isPending
                }
                className={kelasSelect}
              >
                {daftarPeruntukan.map((o) => (
                  <option key={o.nilai} value={o.nilai}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DateTimeWibField
            id="ubah-jam-mulai"
            label="Jam Mulai Siap Diambil"
            value={jamMulai}
            onChange={(val) => {
              setJamMulai(val);
              setGalatKolom((p) => ({ ...p, jam_ambil_mulai: undefined }));
            }}
            minTanggal={tanggalHariIniWib()}
            wajib
            galat={galatKolom.jam_ambil_mulai}
            disabled={mutasiUbah.isPending}
          />

          <DateTimeWibField
            id="ubah-jam-selesai"
            label="Batas Jam Terakhir"
            value={jamSelesai}
            onChange={(val) => {
              setJamSelesai(val);
              setGalatKolom((p) => ({ ...p, jam_ambil_selesai: undefined }));
            }}
            minTanggal={tanggalHariIniWib()}
            wajib
            galat={galatKolom.jam_ambil_selesai}
            disabled={mutasiUbah.isPending}
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ubah-deskripsi" className="text-[16px] font-medium text-teks-900">
              Deskripsi Tambahan (Opsional)
            </label>
            <textarea
              id="ubah-deskripsi"
              rows={2}
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              disabled={mutasiUbah.isPending}
              className="w-full px-3.5 py-2.5 rounded-kecil bg-krem-100 text-[16px] text-teks-900 border border-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ubah-kondisi" className="text-[16px] font-medium text-teks-900">
              Kondisi Bahan (Opsional)
            </label>
            <textarea
              id="ubah-kondisi"
              rows={2}
              value={kondisi}
              onChange={(e) => setKondisi(e.target.value)}
              disabled={mutasiUbah.isPending}
              className="w-full px-3.5 py-2.5 rounded-kecil bg-krem-100 text-[16px] text-teks-900 border border-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
            />
          </div>

          {!adalahSisaMasakan ? (
            <div className="flex flex-col gap-2 pt-1 border-t border-krem-200">
              <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer text-[16px] font-medium text-teks-900">
                <input
                  type="checkbox"
                  checked={gantiFoto}
                  onChange={(e) => {
                    setGantiFoto(e.target.checked);
                    if (!e.target.checked) setDaftarFotoBaru([]);
                    setGalatKolom((p) => ({ ...p, foto: undefined }));
                  }}
                  disabled={mutasiUbah.isPending}
                  className="h-5 w-5 accent-hijau-700 rounded"
                />
                <span>Ganti foto barang (akan mengembalikan ke Menunggu Verifikasi)</span>
              </label>

              {gantiFoto ? (
                <UnggahFotoBarangField
                  daftarFoto={daftarFotoBaru}
                  onUbahDaftarFoto={setDaftarFotoBaru}
                  namaBarang={namaBarang}
                  galat={galatKolom.foto}
                  onGalat={(pesan) => setGalatKolom((p) => ({ ...p, foto: pesan }))}
                  disabled={mutasiUbah.isPending}
                />
              ) : null}
            </div>
          ) : null}
        </form>
      )}
    </Modal>
  );
}
