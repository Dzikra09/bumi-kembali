import React, { useState, useEffect } from 'react';
import {
  Building2,
  MapPin,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { Badge, Button, Card, useToast } from '../../../components';
import { useAuth } from '../../../core/auth';
import { normalkanNomorWhatsApp } from '../../../core/utils';
import { InputField, OPSI_TUJUAN_PENERIMA } from '../../auth';
import { NavigasiPeran } from '../components/NavigasiPeran';
import { FieldTerkunci } from '../components/FieldTerkunci';
import { KoordinatField } from '../components/KoordinatField';
import { BagianBuktiVerifikasi } from '../components/BagianBuktiVerifikasi';
import { useProfil, usePerbaruiProfil, ambilPesanGalatProfil } from '../hooks/useProfilApi';

const LAT_MIN = -11;
const LAT_MAX = 6;
const LON_MIN = 95;
const LON_MAX = 141;

/**
 * Menghitung daftar bagian profil yang belum terisi sesuai logika `fn_profil_lengkap`
 * di basis data (System_Design.md Bagian 2.2, D-13).
 */
function daftarBagianBelumLengkap(profil, peran) {
  if (!profil) return [];
  const kurang = [];

  if (!profil.kontak || !String(profil.kontak).trim()) {
    kurang.push('Nomor WhatsApp aktif');
  }
  if (!profil.alamat || !String(profil.alamat).trim()) {
    kurang.push('Alamat lengkap');
  }
  if (profil.latitude === null || profil.latitude === undefined || profil.longitude === null || profil.longitude === undefined) {
    kurang.push('Titik lokasi (latitude & longitude)');
  }

  if (peran === 'Pemasok') {
    if (!profil.area_tampil || !String(profil.area_tampil).trim()) {
      kurang.push('Wilayah tampil publik');
    }
    if (!profil.titik_serah_terima || !String(profil.titik_serah_terima).trim()) {
      kurang.push('Titik serah terima di luar dapur');
    }
  }

  return kurang;
}

function cariSubIdTujuanDefault(nilaiTujuan) {
  const cocok = OPSI_TUJUAN_PENERIMA.find((o) => o.nilai === nilaiTujuan);
  return cocok ? cocok.id : OPSI_TUJUAN_PENERIMA[0].id;
}

export function ProfilPage() {
  const { tampilkanToast } = useToast();
  const { pengguna, perbaruiPengguna } = useAuth();
  const peran = pengguna?.peran || 'Pemasok';

  const { data: profil, isLoading, isError, refetch } = useProfil();
  const mutasiSimpan = usePerbaruiProfil();

  const [nama, setNama] = useState('');
  const [kontak, setKontak] = useState('');
  const [alamat, setAlamat] = useState('');
  const [areaTampil, setAreaTampil] = useState('');
  const [titikSerahTerima, setTitikSerahTerima] = useState('');
  const [subTujuanId, setSubTujuanId] = useState(OPSI_TUJUAN_PENERIMA[0].id);
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [galatKolom, setGalatKolom] = useState({});

  function isiFormDariProfil(data) {
    if (!data) return;
    setNama(data.nama || '');
    setKontak(data.kontak || '');
    setAlamat(data.alamat || '');
    setAreaTampil(data.area_tampil || '');
    setTitikSerahTerima(data.titik_serah_terima || '');
    setSubTujuanId((sebelumnya) => {
      const opsiSekarang = OPSI_TUJUAN_PENERIMA.find((o) => o.id === sebelumnya);
      if (opsiSekarang && opsiSekarang.nilai === data.jenis_tujuan) {
        return sebelumnya;
      }
      return cariSubIdTujuanDefault(data.jenis_tujuan);
    });
    setLatitude(data.latitude !== null && data.latitude !== undefined ? String(data.latitude) : '');
    setLongitude(data.longitude !== null && data.longitude !== undefined ? String(data.longitude) : '');
    setGalatKolom({});
  }

  useEffect(() => {
    if (profil) {
      isiFormDariProfil(profil);
    }
  }, [profil]);

  function hapusGalatKolom(kunci) {
    setGalatKolom((prev) => {
      if (!prev[kunci]) return prev;
      const salinan = { ...prev };
      delete salinan[kunci];
      return salinan;
    });
  }

  function validasiKlien() {
    const galat = {};

    if (!nama.trim()) {
      galat.nama = 'Nama wajib diisi.';
    } else if (nama.trim().length > 100) {
      galat.nama = 'Nama maksimal 100 karakter.';
    }

    const kontakNormal = normalkanNomorWhatsApp(kontak);
    const kontakMentah = kontak.replace(/[\s-]/g, '');
    const awalanSah =
      kontakMentah.startsWith('08') ||
      kontakMentah.startsWith('62') ||
      kontakMentah.startsWith('+62');

    if (!kontak.trim()) {
      galat.kontak = 'Nomor WhatsApp wajib diisi.';
    } else if (!awalanSah || !/^62[0-9]{8,14}$/.test(kontakNormal)) {
      galat.kontak = 'Nomor WhatsApp harus diawali 08 atau 62 (10–16 digit).';
    }

    if (!alamat.trim()) {
      galat.alamat = 'Alamat lengkap wajib diisi.';
    }

    if (peran === 'Pemasok') {
      if (!areaTampil.trim()) {
        galat.area_tampil = 'Wilayah tampil publik wajib diisi.';
      }
      if (!titikSerahTerima.trim()) {
        galat.titik_serah_terima = 'Titik serah terima di luar dapur wajib diisi.';
      }
    }

    const latTerisi = String(latitude).trim() !== '';
    const lonTerisi = String(longitude).trim() !== '';

    if (latTerisi !== lonTerisi) {
      if (!latTerisi) galat.latitude = 'Latitude wajib diisi bersama longitude.';
      if (!lonTerisi) galat.longitude = 'Longitude wajib diisi bersama latitude.';
    } else if (latTerisi && lonTerisi) {
      const angkaLat = Number(latitude);
      const angkaLon = Number(longitude);
      if (!Number.isFinite(angkaLat) || angkaLat < LAT_MIN || angkaLat > LAT_MAX) {
        galat.latitude = `Latitude harus angka antara ${LAT_MIN} sampai ${LAT_MAX} (wilayah Indonesia).`;
      }
      if (!Number.isFinite(angkaLon) || angkaLon < LON_MIN || angkaLon > LON_MAX) {
        galat.longitude = `Longitude harus angka antara ${LON_MIN} sampai ${LON_MAX} (wilayah Indonesia).`;
      }
    }

    return galat;
  }

  function tanganiSimpan(e) {
    e.preventDefault();
    const galat = validasiKlien();
    if (Object.keys(galat).length > 0) {
      setGalatKolom(galat);
      tampilkanToast('Isian belum lengkap atau belum benar. Periksa kolom yang ditandai.', 'galat');
      return;
    }

    const payload = {
      nama: nama.trim(),
      kontak: kontak.trim(),
      alamat: alamat.trim(),
    };

    if (peran === 'Pemasok') {
      payload.area_tampil = areaTampil.trim();
      payload.titik_serah_terima = titikSerahTerima.trim();
    } else {
      const opsi =
        OPSI_TUJUAN_PENERIMA.find((o) => o.id === subTujuanId) || OPSI_TUJUAN_PENERIMA[0];
      payload.jenis_tujuan = opsi.nilai;
    }

    if (String(latitude).trim() !== '' && String(longitude).trim() !== '') {
      payload.latitude = Number(latitude);
      payload.longitude = Number(longitude);
    }

    mutasiSimpan.mutate(payload, {
      onSuccess: (dataBaru) => {
        perbaruiPengguna({
          nama: dataBaru.nama,
          profil_lengkap: dataBaru.profil_lengkap,
          ...(dataBaru.jenis_tujuan ? { jenis_tujuan: dataBaru.jenis_tujuan } : {}),
        });
        tampilkanToast('Perubahan profil berhasil disimpan.', 'sukses');
      },
      onError: (err) => {
        const info = ambilPesanGalatProfil(err);
        if (Object.keys(info.detailMap).length > 0) {
          setGalatKolom(info.detailMap);
        }
        tampilkanToast(info.pesan, 'galat');
      },
    });
  }

  function tanganiReset() {
    if (profil) {
      isiFormDariProfil(profil);
      tampilkanToast('Formulir dikembalikan ke data tersimpan terakhir.', 'info');
    }
  }

  const statusVerif = peran === 'Pemasok' ? profil?.status_v3 : profil?.status_verifikasi;
  const kodeVerif = peran === 'Pemasok' ? 'V3' : 'V1';
  const jenisEnumStatus = peran === 'Pemasok' ? 'status_v3_t' : 'status_v1_t';
  const kekurangan = daftarBagianBelumLengkap(profil, peran);

  return (
    <div className="min-h-screen bg-krem-50 text-teks-900">
      <NavigasiPeran />

      <main className="max-w-[1280px] mx-auto px-4 tablet:px-6 py-6 tablet:py-8 flex flex-col gap-6">
        {/* Header Halaman (selaras referensi-ui/Profil Pemasok & Penerima) */}
        <div className="flex flex-col tablet:flex-row tablet:flex-wrap tablet:items-center tablet:justify-between gap-4">
          <div>
            <h1 className="text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-hijau-700">
              {peran === 'Pemasok' ? 'Profil Pemasok' : 'Profil Penerima'}
            </h1>
            <p className="mt-1 text-[16px] leading-[24px] text-teks-600">
              Kelola identitas akun, lokasi operasional, dan status verifikasi.
            </p>
          </div>

          {profil ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 rounded-besar bg-white border border-krem-200 px-3.5 py-2">
                <ShieldCheck className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                <span className="text-[14px] font-medium text-teks-600">
                  Status {kodeVerif}:
                </span>
                <Badge status={statusVerif} jenisEnum={jenisEnumStatus}>
                  {statusVerif}
                </Badge>
              </div>

              {profil.profil_lengkap ? (
                <Badge status="Terverifikasi" jenisEnum="status_v1_t">
                  <CheckCircle2 className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  Profil Lengkap
                </Badge>
              ) : (
                <Badge status="Perlu Revisi" jenisEnum="status_v1_t">
                  <AlertCircle className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  Profil Belum Lengkap
                </Badge>
              )}
            </div>
          ) : null}
        </div>

        {/* Keadaan memuat & galat */}
        {isLoading ? (
          <Card>
            <p className="text-[16px] leading-[24px] text-teks-600">
              Memuat data profil...
            </p>
          </Card>
        ) : isError ? (
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-[16px] leading-[24px] text-merah-700 font-medium">
                Gagal memuat data profil dari server.
              </p>
              <Button varian="sekunder" onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </div>
          </Card>
        ) : profil ? (
          <>
            {/* Indikator profil_lengkap bila belum lengkap (D-13) */}
            {!profil.profil_lengkap ? (
              <div
                role="status"
                className="flex items-start gap-3 rounded-besar bg-oranye-100 border border-oranye-300 p-4 md:p-5 text-oranye-700"
              >
                <AlertCircle className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-[18px] leading-[26px] font-semibold">
                    Profil Belum Lengkap
                  </h2>
                  <p className="mt-1 text-[16px] leading-[24px] text-teks-900">
                    {peran === 'Pemasok'
                      ? 'Kamu harus melengkapi profil sebelum dapat mengunggah barang ke katalog.'
                      : 'Kamu harus melengkapi profil sebelum dapat memesan barang.'}
                  </p>
                  {kekurangan.length > 0 ? (
                    <ul className="mt-2 list-disc list-inside text-[16px] leading-[24px] text-teks-900 font-medium">
                      {kekurangan.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* Formulir Profil 1 Kolom di Ponsel/Tablet & 2 Kolom di Desktop */}
            <form onSubmit={tanganiSimpan} noValidate className="flex flex-col gap-6">
              <div className="grid grid-cols-1 desktop:grid-cols-2 gap-6 items-start">
                {/* Kartu Kiri: Data Identitas */}
                <Card>
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <div className="flex items-center gap-2.5">
                      <Building2 className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                      <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                        {peran === 'Pemasok'
                          ? 'Data Identitas Pemasok'
                          : 'Data Identitas Penerima'}
                      </h2>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    <InputField
                      id="profil-nama"
                      name="nama"
                      label={
                        peran === 'Pemasok'
                          ? 'Nama Pemasok / Lembaga'
                          : 'Nama Lengkap / Kelompok'
                      }
                      value={nama}
                      onChange={(e) => {
                        setNama(e.target.value);
                        hapusGalatKolom('nama');
                      }}
                      wajib
                      galat={galatKolom.nama}
                      disabled={mutasiSimpan.isPending}
                      keterangan="Nama resmi yang tampil saat pesanan dikonfirmasi."
                    />

                    {peran === 'Pemasok' ? (
                      <FieldTerkunci
                        label="Tipe Pemasok"
                        nilai={profil.tipe_pemasok}
                        teksKunci="Terkunci"
                        keterangan="Tipe akun ditetapkan saat pendaftaran awal."
                      />
                    ) : null}

                    <FieldTerkunci
                      label="Alamat Email"
                      nilai={profil.email}
                      teksKunci="Terkunci Sistem"
                      keterangan="Hubungi Admin bila perlu mengganti email akun."
                    />

                    <InputField
                      id="profil-kontak"
                      name="kontak"
                      type="tel"
                      label="Nomor WhatsApp Aktif"
                      value={kontak}
                      onChange={(e) => {
                        setKontak(e.target.value);
                        hapusGalatKolom('kontak');
                      }}
                      placeholder="081234567890"
                      wajib
                      galat={galatKolom.kontak}
                      disabled={mutasiSimpan.isPending}
                      keterangan="Format 08 atau 62. Hanya dibagikan ke lawan transaksi setelah pesanan dikonfirmasi."
                    />

                    {peran === 'Penerima' ? (
                      <fieldset className="flex flex-col gap-2 pt-1">
                        <legend className="text-[16px] leading-[24px] font-medium text-teks-900 mb-1">
                          Tujuan Pemanfaatan
                          <span className="text-merah-700 ml-1" aria-hidden="true">*</span>
                        </legend>

                        <div className="flex flex-col gap-2">
                          {OPSI_TUJUAN_PENERIMA.map((opsi) => {
                            const aktif = subTujuanId === opsi.id;
                            return (
                              <label
                                key={opsi.id}
                                className={[
                                  'flex items-start gap-3 min-h-[44px] p-3 rounded-kecil border cursor-pointer transition-colors',
                                  aktif
                                    ? 'bg-hijau-50 border-hijau-700'
                                    : 'bg-krem-100 border-transparent hover:border-krem-200',
                                ].join(' ')}
                              >
                                <input
                                  type="radio"
                                  name="sub_tujuan_penerima"
                                  value={opsi.id}
                                  checked={aktif}
                                  onChange={() => setSubTujuanId(opsi.id)}
                                  disabled={mutasiSimpan.isPending}
                                  className="mt-1 h-4 w-4 accent-hijau-700"
                                />
                                <span className="flex flex-col">
                                  <span className="text-[16px] leading-[24px] font-semibold text-teks-900">
                                    {opsi.label}
                                  </span>
                                  <span className="text-[14px] leading-[20px] text-teks-600">
                                    {opsi.keterangan}
                                  </span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                    ) : null}
                  </div>
                </Card>

                {/* Kartu Kanan: Lokasi, Koordinat & Serah Terima */}
                <Card>
                  <div className="flex items-center gap-2.5 mb-5">
                    <MapPin className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                    <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                      {peran === 'Pemasok' ? 'Lokasi & Serah Terima' : 'Lokasi & Koordinat'}
                    </h2>
                  </div>

                  <div className="flex flex-col gap-4">
                    {peran === 'Pemasok' ? (
                      <InputField
                        id="profil-area"
                        name="area_tampil"
                        label="Wilayah Tampil Umum (Katalog Publik)"
                        value={areaTampil}
                        onChange={(e) => {
                          setAreaTampil(e.target.value);
                          hapusGalatKolom('area_tampil');
                        }}
                        placeholder="Contoh: Coblong, Kota Bandung"
                        wajib
                        galat={galatKolom.area_tampil}
                        disabled={mutasiSimpan.isPending}
                        keterangan="Satu-satunya nama lokasi yang boleh tampil di katalog umum tanpa membuka alamat lengkap."
                      />
                    ) : null}

                    {/* Alamat Lengkap (textarea berpola Design_System Form Input) */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="profil-alamat"
                        className="text-[16px] leading-[24px] font-medium text-teks-900"
                      >
                        Alamat Lengkap
                        <span className="text-merah-700 ml-1" aria-hidden="true">*</span>
                      </label>
                      <textarea
                        id="profil-alamat"
                        name="alamat"
                        rows={3}
                        value={alamat}
                        onChange={(e) => {
                          setAlamat(e.target.value);
                          hapusGalatKolom('alamat');
                        }}
                        placeholder="Contoh: Jl. Merdeka No. 45, RT 03/RW 05"
                        disabled={mutasiSimpan.isPending}
                        aria-invalid={Boolean(galatKolom.alamat)}
                        className={[
                          'w-full px-3.5 py-2.5 rounded-kecil bg-krem-100',
                          'text-[16px] leading-[24px] text-teks-900 placeholder:text-teks-400',
                          'border transition-colors resize-y',
                          galatKolom.alamat ? 'border-merah-700' : 'border-transparent',
                          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                          'disabled:opacity-60 disabled:cursor-not-allowed',
                        ].join(' ')}
                      />
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        {peran === 'Pemasok'
                          ? 'Alamat lengkap dapur tidak pernah ditampilkan ke publik maupun Penerima.'
                          : 'Alamat hanya dipakai untuk kelengkapan verifikasi akun.'}
                      </p>
                      {galatKolom.alamat ? (
                        <p role="alert" className="text-[14px] leading-[20px] font-medium text-merah-700">
                          {galatKolom.alamat}
                        </p>
                      ) : null}
                    </div>

                    {peran === 'Pemasok' ? (
                      <InputField
                        id="profil-serah-terima"
                        name="titik_serah_terima"
                        label="Titik Serah Terima di Luar Dapur"
                        value={titikSerahTerima}
                        onChange={(e) => {
                          setTitikSerahTerima(e.target.value);
                          hapusGalatKolom('titik_serah_terima');
                        }}
                        placeholder="Contoh: Pos satpam gerbang depan / area parkir samping"
                        wajib
                        galat={galatKolom.titik_serah_terima}
                        disabled={mutasiSimpan.isPending}
                        keterangan="Baru terlihat oleh Penerima setelah pesanan dikonfirmasi."
                      />
                    ) : null}

                    <KoordinatField
                      latitude={latitude}
                      longitude={longitude}
                      onUbahLatitude={(nilai) => {
                        setLatitude(nilai);
                        hapusGalatKolom('latitude');
                      }}
                      onUbahLongitude={(nilai) => {
                        setLongitude(nilai);
                        hapusGalatKolom('longitude');
                      }}
                      onIsiPasangan={(latBaru, lonBaru) => {
                        setLatitude(latBaru);
                        setLongitude(lonBaru);
                        hapusGalatKolom('latitude');
                        hapusGalatKolom('longitude');
                      }}
                      galatLat={galatKolom.latitude}
                      galatLon={galatKolom.longitude}
                      disabled={mutasiSimpan.isPending}
                    />
                  </div>
                </Card>
              </div>

              {/* Action Bar Bawah (selaras referensi-ui & D-41) */}
              <Card>
                <div className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-4">
                  <p className="text-[14px] leading-[20px] text-teks-600">
                    Perubahan profil langsung aktif setelah disimpan (perubahan titik lokasi
                    maksimal 3 kali per 24 jam).
                  </p>

                  <div className="flex flex-col tablet:flex-row tablet:items-center tablet:justify-end gap-3 w-full tablet:w-auto">
                    <div className="w-full tablet:w-auto">
                      <Button
                        type="button"
                        varian="garis"
                        lebarPenuh
                        onClick={tanganiReset}
                        disabled={mutasiSimpan.isPending}
                      >
                        <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Reset Formulir</span>
                      </Button>
                    </div>

                    <div className="w-full tablet:w-auto">
                      <Button
                        type="submit"
                        varian="primer"
                        lebarPenuh
                        memuat={mutasiSimpan.isPending}
                      >
                        <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Simpan Perubahan</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            </form>

            {/* Bagian Unggah / Pengajuan Ulang Bukti Verifikasi (hanya tampil sesuai aturan) */}
            <BagianBuktiVerifikasi
              peran={peran}
              tipePemasok={profil.tipe_pemasok}
              status={statusVerif}
              catatanVerifikasi={profil.catatan_verifikasi}
              buktiUrl={
                peran === 'Pemasok'
                  ? profil.bukti_legitimasi_url
                  : profil.bukti_kegiatan_url
              }
              onSuksesBukti={(hasil) => {
                perbaruiPengguna({
                  status: hasil.status,
                  profil_lengkap: hasil.profil_lengkap,
                });
              }}
            />
          </>
        ) : null}
      </main>
    </div>
  );
}
