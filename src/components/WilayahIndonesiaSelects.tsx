import { useEffect, useState } from 'react';

export interface WilayahOption {
  id: string;
  name: string;
}

const wilayahCache = new Map<string, WilayahOption[]>();

async function fetchWilayahJson(url: string): Promise<WilayahOption[]> {
  const cached = wilayahCache.get(url);
  if (cached) return cached;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Gagal memuat wilayah');
  const data = (await res.json()) as WilayahOption[];
  const list = Array.isArray(data) ? data : [];
  wilayahCache.set(url, list);
  return list;
}

interface WilayahIndonesiaSelectsProps {
  provinsi: string;
  kabupaten: string;
  kecamatan: string;
  kelurahan: string;
  onChange: (next: {
    provinsi: string;
    kabupaten: string;
    kecamatan: string;
    kelurahan: string;
  }) => void;
  inputClassName?: string;
  required?: boolean;
}

export function WilayahIndonesiaSelects({
  provinsi,
  kabupaten,
  kecamatan,
  kelurahan,
  onChange,
  inputClassName = 'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]',
  required = false,
}: WilayahIndonesiaSelectsProps) {
  const [provinces, setProvinces] = useState<WilayahOption[]>([]);
  const [regencies, setRegencies] = useState<WilayahOption[]>([]);
  const [districts, setDistricts] = useState<WilayahOption[]>([]);
  const [villages, setVillages] = useState<WilayahOption[]>([]);

  const [selectedProvId, setSelectedProvId] = useState('');
  const [selectedRegId, setSelectedRegId] = useState('');
  const [selectedDistId, setSelectedDistId] = useState('');

  // Load all 38 provinces across Indonesia
  useEffect(() => {
    let active = true;
    fetchWilayahJson('https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json')
      .then((list) => {
        if (!active) return;
        setProvinces(list);
      })
      .catch(() => {
        if (!active) return;
        setProvinces([
          { id: '31', name: 'DKI JAKARTA' },
          { id: '32', name: 'JAWA BARAT' },
          { id: '33', name: 'JAWA TENGAH' },
          { id: '35', name: 'JAWA TIMUR' },
        ]);
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync province selection when pre-populated for edit
  useEffect(() => {
    if (!provinsi || provinces.length === 0) {
      if (!provinsi) setSelectedProvId('');
      return;
    }
    const found = provinces.find(
      (p) => p.name.toLowerCase() === provinsi.trim().toLowerCase()
    );
    if (found && found.id !== selectedProvId) {
      setSelectedProvId(found.id);
    }
  }, [provinsi, provinces, selectedProvId]);

  // Load regencies
  useEffect(() => {
    if (!selectedProvId) {
      setRegencies([]);
      return;
    }
    let active = true;
    fetchWilayahJson(
      `https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${selectedProvId}.json`
    )
      .then((list) => {
        if (active) setRegencies(list);
      })
      .catch(() => {
        if (active) setRegencies([]);
      });
    return () => {
      active = false;
    };
  }, [selectedProvId]);

  useEffect(() => {
    if (!kabupaten || regencies.length === 0) {
      if (!kabupaten) setSelectedRegId('');
      return;
    }
    const found = regencies.find(
      (r) => r.name.toLowerCase() === kabupaten.trim().toLowerCase()
    );
    if (found && found.id !== selectedRegId) {
      setSelectedRegId(found.id);
    }
  }, [kabupaten, regencies, selectedRegId]);

  // Load districts
  useEffect(() => {
    if (!selectedRegId) {
      setDistricts([]);
      return;
    }
    let active = true;
    fetchWilayahJson(
      `https://www.emsifa.com/api-wilayah-indonesia/api/districts/${selectedRegId}.json`
    )
      .then((list) => {
        if (active) setDistricts(list);
      })
      .catch(() => {
        if (active) setDistricts([]);
      });
    return () => {
      active = false;
    };
  }, [selectedRegId]);

  useEffect(() => {
    if (!kecamatan || districts.length === 0) {
      if (!kecamatan) setSelectedDistId('');
      return;
    }
    const found = districts.find(
      (d) => d.name.toLowerCase() === kecamatan.trim().toLowerCase()
    );
    if (found && found.id !== selectedDistId) {
      setSelectedDistId(found.id);
    }
  }, [kecamatan, districts, selectedDistId]);

  // Load villages
  useEffect(() => {
    if (!selectedDistId) {
      setVillages([]);
      return;
    }
    let active = true;
    fetchWilayahJson(
      `https://www.emsifa.com/api-wilayah-indonesia/api/villages/${selectedDistId}.json`
    )
      .then((list) => {
        if (active) setVillages(list);
      })
      .catch(() => {
        if (active) setVillages([]);
      });
    return () => {
      active = false;
    };
  }, [selectedDistId]);

  return (
    <>
      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          Provinsi {required ? '*' : ''}
        </label>
        <select
          required={required}
          value={selectedProvId}
          onChange={(e) => {
            const id = e.target.value;
            const pObj = provinces.find((p) => p.id === id);
            setSelectedProvId(id);
            setSelectedRegId('');
            setSelectedDistId('');
            onChange({
              provinsi: pObj ? pObj.name : '',
              kabupaten: '',
              kecamatan: '',
              kelurahan: '',
            });
          }}
          className={inputClassName}
        >
          <option value="">
            {provinsi && !selectedProvId ? provinsi : 'Pilih Provinsi se-Indonesia...'}
          </option>
          {provinces.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          Kabupaten / Kota {required ? '*' : ''}
        </label>
        <select
          required={required && Boolean(selectedProvId)}
          value={selectedRegId}
          disabled={!selectedProvId}
          onChange={(e) => {
            const id = e.target.value;
            const rObj = regencies.find((r) => r.id === id);
            setSelectedRegId(id);
            setSelectedDistId('');
            onChange({
              provinsi,
              kabupaten: rObj ? rObj.name : '',
              kecamatan: '',
              kelurahan: '',
            });
          }}
          className={`${inputClassName} disabled:opacity-55`}
        >
          <option value="">
            {kabupaten && !selectedRegId ? kabupaten : 'Pilih Kabupaten/Kota...'}
          </option>
          {regencies.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          Kecamatan {required ? '*' : ''}
        </label>
        <select
          required={required && Boolean(selectedRegId)}
          value={selectedDistId}
          disabled={!selectedRegId}
          onChange={(e) => {
            const id = e.target.value;
            const dObj = districts.find((d) => d.id === id);
            setSelectedDistId(id);
            onChange({
              provinsi,
              kabupaten,
              kecamatan: dObj ? dObj.name : '',
              kelurahan: '',
            });
          }}
          className={`${inputClassName} disabled:opacity-55`}
        >
          <option value="">
            {kecamatan && !selectedDistId ? kecamatan : 'Pilih Kecamatan...'}
          </option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          Desa / Kelurahan {required ? '*' : ''}
        </label>
        <select
          required={required && Boolean(selectedDistId)}
          value={kelurahan}
          disabled={!selectedDistId && !kelurahan}
          onChange={(e) =>
            onChange({
              provinsi,
              kabupaten,
              kecamatan,
              kelurahan: e.target.value,
            })
          }
          className={`${inputClassName} disabled:opacity-55`}
        >
          <option value="">Pilih Desa/Kelurahan...</option>
          {kelurahan &&
            !villages.some((v) => v.name.toLowerCase() === kelurahan.toLowerCase()) && (
              <option value={kelurahan}>{kelurahan}</option>
            )}
          {villages.map((v) => (
            <option key={v.id} value={v.name}>
              {v.name}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
