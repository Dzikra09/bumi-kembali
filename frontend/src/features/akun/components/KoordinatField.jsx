import React, { useState } from 'react';
import { MapPin, ShieldCheck } from 'lucide-react';
import { Button, useToast } from '../../../components';
import { InputField } from '../../auth';

const LAT_MIN = -11;
const LAT_MAX = 6;
const LON_MIN = 95;
const LON_MAX = 141;

/**
 * Input titik lokasi (latitude/longitude) dengan tombol "Gunakan lokasi saya"
 * berbasis Geolocation API peramban dan isian manual sebagai alternatif (FR-06, D-61).
 */
export function KoordinatField({
  latitude,
  longitude,
  onUbahLatitude,
  onUbahLongitude,
  onIsiPasangan,
  galatLat = '',
  galatLon = '',
  disabled = false,
}) {
  const { tampilkanToast } = useToast();
  const [mengambilLokasi, setMengambilLokasi] = useState(false);

  function ambilLokasiSaya() {
    if (!navigator.geolocation) {
      tampilkanToast('Peramban tidak mendukung fitur lokasi GPS. Silakan isi koordinat secara manual.', 'galat');
      return;
    }

    setMengambilLokasi(true);
    navigator.geolocation.getCurrentPosition(
      (posisi) => {
        setMengambilLokasi(false);
        const lat = Number(posisi.coords.latitude.toFixed(6));
        const lon = Number(posisi.coords.longitude.toFixed(6));

        if (lat < LAT_MIN || lat > LAT_MAX || lon < LON_MIN || lon > LON_MAX) {
          tampilkanToast(
            'Titik lokasi terdeteksi di luar wilayah Indonesia (-11 s.d. 6 dan 95 s.d. 141). Periksa atau isi manual.',
            'peringatan'
          );
        } else {
          tampilkanToast('Koordinat lokasi berhasil diisi dari GPS perangkat.', 'sukses');
        }

        onIsiPasangan(String(lat), String(lon));
      },
      (err) => {
        setMengambilLokasi(false);
        let pesan = 'Gagal mengambil lokasi perangkat. Silakan isi koordinat secara manual.';
        if (err.code === err.PERMISSION_DENIED) {
          pesan = 'Izin lokasi ditolak peramban. Aktifkan izin lokasi atau isi koordinat secara manual.';
        } else if (err.code === err.TIMEOUT) {
          pesan = 'Waktu pencarian lokasi habis. Coba lagi atau isi koordinat secara manual.';
        }
        tampilkanToast(pesan, 'galat');
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col tablet:flex-row tablet:items-center tablet:justify-between gap-2.5">
        <span className="text-[16px] leading-[24px] font-medium text-teks-900">
          Titik Lokasi (Koordinat)
          <span className="text-merah-700 ml-1" aria-hidden="true">*</span>
        </span>

        <div className="w-full tablet:w-auto">
          <Button
            type="button"
            varian="sekunder"
            lebarPenuh
            onClick={ambilLokasiSaya}
            disabled={disabled}
            memuat={mengambilLokasi}
          >
            <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Gunakan lokasi saya</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 tablet:grid-cols-2 gap-3">
        <InputField
          id="profil-latitude"
          name="latitude"
          type="number"
          label="Latitude (Lintang)"
          value={latitude}
          onChange={(e) => onUbahLatitude(e.target.value)}
          placeholder="-6.208800"
          galat={galatLat}
          disabled={disabled || mengambilLokasi}
          keterangan="Rentang Indonesia: -11 s.d. 6"
        />

        <InputField
          id="profil-longitude"
          name="longitude"
          type="number"
          label="Longitude (Bujur)"
          value={longitude}
          onChange={(e) => onUbahLongitude(e.target.value)}
          placeholder="106.845600"
          galat={galatLon}
          disabled={disabled || mengambilLokasi}
          keterangan="Rentang Indonesia: 95 s.d. 141"
        />
      </div>

      <div className="flex items-start gap-2.5 rounded-kecil bg-hijau-50 px-3.5 py-2.5 text-[14px] leading-[20px] text-hijau-700">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Koordinat persis tidak pernah ditampilkan ke pengguna lain. Perubahan titik lokasi
          dibatasi maksimal 3 kali dalam 24 jam.
        </span>
      </div>
    </div>
  );
}
