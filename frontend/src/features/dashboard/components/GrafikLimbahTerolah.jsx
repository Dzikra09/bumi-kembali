import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { WARNA } from '../../../styles/tokens';
import {
  KATEGORI_GRAFIK_PEMASOK,
  formatAngkaKg,
  formatLabelBulanLengkap,
  formatLabelBulanSingkat,
} from '../constants';

function TooltipLimbahTerolah({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const baris = payload[0]?.payload;
  if (!baris) return null;

  return (
    <div className="bg-white border border-krem-200 rounded-sedang shadow-elevasi-1 p-3 text-[14px] leading-[20px] min-w-[180px] max-w-[260px]">
      <p className="font-semibold text-teks-900 mb-2">
        {formatLabelBulanLengkap(baris.bulan)}
      </p>
      <div className="flex flex-col gap-1.5">
        {KATEGORI_GRAFIK_PEMASOK.map((kat) => (
          <div key={kat.key} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 text-teks-600">
              <span
                className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                style={{ backgroundColor: kat.warna }}
                aria-hidden="true"
              />
              <span>{kat.label}</span>
            </span>
            <span className="font-semibold text-teks-900 tabular-nums">
              {formatAngkaKg(baris[kat.key])} kg
            </span>
          </div>
        ))}
        <div className="pt-1.5 mt-1 border-t border-krem-200 flex items-center justify-between gap-4">
          <span className="font-semibold text-teks-900">Total Bulan Ini</span>
          <span className="font-bold text-hijau-700 tabular-nums">
            {formatAngkaKg(baris.total_kg)} kg
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Grafik batang bertumpuk Recharts untuk riwayat limbah terolah per bulan per kategori (BR-17).
 * Bila `kosong` bernilai true, menampilkan pesan "Belum ada data" (FR-62) alih-alih grafik kosong.
 */
export function GrafikLimbahTerolah({
  grafik = [],
  totalPerKategori = {},
  kosong = true,
  memuat = false,
}) {
  const lintasTahun =
    grafik.length > 1 &&
    grafik[0]?.bulan?.slice(0, 4) !== grafik[grafik.length - 1]?.bulan?.slice(0, 4);

  const dataGrafik = grafik.map((item) => ({
    ...item,
    labelBulan: formatLabelBulanSingkat(item.bulan, lintasTahun),
  }));

  if (memuat) {
    return (
      <div className="h-[320px] flex items-center justify-center bg-krem-100 rounded-besar">
        <p className="text-[16px] leading-[24px] text-teks-600">
          Memuat grafik limbah terolah...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Legenda Kategori + Subtotal Kilogram */}
      <div className="bg-krem-100 rounded-sedang px-3.5 tablet:px-4 py-3 flex flex-wrap items-center gap-x-4 tablet:gap-x-6 gap-y-2">
        {KATEGORI_GRAFIK_PEMASOK.map((kat) => (
          <div key={kat.key} className="inline-flex items-center gap-2 text-[14px] leading-[20px]">
            <span
              className="w-3 h-3 rounded-[3px] shrink-0"
              style={{ backgroundColor: kat.warna }}
              aria-hidden="true"
            />
            <span className="font-semibold text-teks-900">{kat.label}</span>
            <span className="text-teks-600 tabular-nums">
              ({formatAngkaKg(totalPerKategori[kat.key] ?? 0)} kg)
            </span>
          </div>
        ))}
      </div>

      {/* Keadaan Kosong vs Grafik Recharts */}
      {kosong ? (
        <div
          role="status"
          className="min-h-[260px] tablet:h-[300px] py-6 flex flex-col items-center justify-center text-center bg-krem-100 rounded-besar px-4 tablet:px-6 gap-3"
        >
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-hijau-50 text-hijau-700">
            <BarChart3 className="w-6 h-6" aria-hidden="true" />
          </span>
          <h3 className="text-[20px] leading-[28px] font-semibold text-teks-900">
            Belum ada data
          </h3>
          <p className="text-[16px] leading-[24px] text-teks-600 max-w-md">
            Belum ada pesanan berstatus Selesai pada rentang bulan yang dipilih. Data grafik akan
            tampil otomatis setelah serah terima pesanan ditandai selesai.
          </p>
        </div>
      ) : (
        <div className="w-full min-w-0 h-[280px] tablet:h-[320px]" aria-label="Grafik batang riwayat limbah terolah per bulan">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={dataGrafik}
              margin={{ top: 12, right: 8, left: 0, bottom: 4 }}
              maxBarSize={44}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={WARNA.krem[200]} />
              <XAxis
                dataKey="labelBulan"
                tickLine={false}
                axisLine={{ stroke: WARNA.krem[200] }}
                tick={{ fill: WARNA.teks[600], fontSize: 13, fontWeight: 500 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: WARNA.teks[600], fontSize: 12 }}
                tickFormatter={(val) => `${formatAngkaKg(val)}`}
                width={46}
                unit=" kg"
              />
              <Tooltip
                cursor={{ fill: WARNA.krem[100], opacity: 0.7 }}
                content={<TooltipLimbahTerolah />}
              />
              {KATEGORI_GRAFIK_PEMASOK.map((kat, idx) => (
                <Bar
                  key={kat.key}
                  dataKey={kat.key}
                  stackId="limbah"
                  fill={kat.warna}
                  radius={idx === KATEGORI_GRAFIK_PEMASOK.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
