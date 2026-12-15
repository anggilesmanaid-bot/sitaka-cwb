import { useEffect, useState } from 'react';

export interface WilayahOption {
  id: string;
  name: string;
}

function sortWilayahByName(list: WilayahOption[]): WilayahOption[] {
  return [...list].sort((a, b) =>
    a.name.localeCompare(b.name, 'id', { sensitivity: 'base' })
  );
}

const FALLBACK_PROVINCES: WilayahOption[] = sortWilayahByName([
  { id: '11', name: 'ACEH' },
  { id: '51', name: 'BALI' },
  { id: '36', name: 'BANTEN' },
  { id: '17', name: 'BENGKULU' },
  { id: '34', name: 'DI YOGYAKARTA' },
  { id: '31', name: 'DKI JAKARTA' },
  { id: '75', name: 'GORONTALO' },
  { id: '15', name: 'JAMBI' },
  { id: '32', name: 'JAWA BARAT' },
  { id: '33', name: 'JAWA TENGAH' },
  { id: '35', name: 'JAWA TIMUR' },
  { id: '61', name: 'KALIMANTAN BARAT' },
  { id: '63', name: 'KALIMANTAN SELATAN' },
  { id: '62', name: 'KALIMANTAN TENGAH' },
  { id: '64', name: 'KALIMANTAN TIMUR' },
  { id: '65', name: 'KALIMANTAN UTARA' },
  { id: '19', name: 'KEPULAUAN BANGKA BELITUNG' },
  { id: '21', name: 'KEPULAUAN RIAU' },
  { id: '18', name: 'LAMPUNG' },
  { id: '81', name: 'MALUKU' },
  { id: '82', name: 'MALUKU UTARA' },
  { id: '52', name: 'NUSA TENGGARA BARAT' },
  { id: '53', name: 'NUSA TENGGARA TIMUR' },
  { id: '94', name: 'PAPUA' },
  { id: '91', name: 'PAPUA BARAT' },
  { id: '14', name: 'RIAU' },
  { id: '76', name: 'SULAWESI BARAT' },
  { id: '73', name: 'SULAWESI SELATAN' },
  { id: '72', name: 'SULAWESI TENGAH' },
  { id: '74', name: 'SULAWESI TENGGARA' },
  { id: '71', name: 'SULAWESI UTARA' },
  { id: '13', name: 'SUMATERA BARAT' },
  { id: '16', name: 'SUMATERA SELATAN' },
  { id: '12', name: 'SUMATERA UTARA' },
]);

const wilayahCache = new Map<string, WilayahOption[]>();

async function fetchWilayahJson(url: string): Promise<WilayahOption[]> {
  const cached = wilayahCache.get(url);
  if (cached) return cached;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Gagal memuat wilayah');
  const data = (await res.json()) as WilayahOption[];
  const list = Array.isArray(data) ? sortWilayahByName(data) : [];
  wilayahCache.set(url, list);
  return list;
}

function normalizeRegencyName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/^(kabupaten|kab\.|kota)\s+/i, '');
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
  labelClassName?: string;
  required?: boolean;
}

export function WilayahIndonesiaSelects({
  provinsi,
  kabupaten,
  kecamatan,
  kelurahan,
  onChange,
  inputClassName = 'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#15803D]',
  labelClassName = 'block text-[11px] font-semibold text-slate-600 mb-1',
  required = false,
}: WilayahIndonesiaSelectsProps) {
  const [provinces, setProvinces] = useState<WilayahOption[]>(FALLBACK_PROVINCES);
  const [regencies, setRegencies] = useState<WilayahOption[]>([]);
  const [districts, setDistricts] = useState<WilayahOption[]>([]);
  const [villages, setVillages] = useState<WilayahOption[]>([]);

  const [loadingRegencies, setLoadingRegencies] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);

  const [selectedProvId, setSelectedProvId] = useState('');
  const [selectedRegId, setSelectedRegId] = useState('');
  const [selectedDistId, setSelectedDistId] = useState('');

  // Load provinces across Indonesia (sorted A-Z by name)
  useEffect(() => {
    let active = true;
    fetchWilayahJson('https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json')
      .then((list) => {
        if (!active || list.length === 0) return;
        setProvinces(sortWilayahByName(list));
      })
      .catch(() => {
        // Keep sorted FALLBACK_PROVINCES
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

  // Load regencies/cities for selected province (sorted A-Z by name)
  useEffect(() => {
    if (!selectedProvId) {
      setRegencies([]);
      setLoadingRegencies(false);
      return;
    }
    let active = true;
    setLoadingRegencies(true);
    fetchWilayahJson(
      `https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${selectedProvId}.json`
    )
      .then((list) => {
        if (active) setRegencies(sortWilayahByName(list));
      })
      .catch(() => {
        if (active) setRegencies([]);
      })
      .finally(() => {
        if (active) setLoadingRegencies(false);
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
    const targetExact = kabupaten.trim().toLowerCase();
    const targetNorm = normalizeRegencyName(kabupaten);
    const found =
      regencies.find((r) => r.name.toLowerCase() === targetExact) ||
      regencies.find((r) => normalizeRegencyName(r.name) === targetNorm);
    if (found && found.id !== selectedRegId) {
      setSelectedRegId(found.id);
    }
  }, [kabupaten, regencies, selectedRegId]);

  // Load districts for selected regency/city (sorted A-Z by name)
  useEffect(() => {
    if (!selectedRegId) {
      setDistricts([]);
      setLoadingDistricts(false);
      return;
    }
    let active = true;
    setLoadingDistricts(true);
    fetchWilayahJson(
      `https://www.emsifa.com/api-wilayah-indonesia/api/districts/${selectedRegId}.json`
    )
      .then((list) => {
        if (active) setDistricts(sortWilayahByName(list));
      })
      .catch(() => {
        if (active) setDistricts([]);
      })
      .finally(() => {
        if (active) setLoadingDistricts(false);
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

  // Load villages/kelurahan for selected district (sorted A-Z by name)
  useEffect(() => {
    if (!selectedDistId) {
      setVillages([]);
      setLoadingVillages(false);
      return;
    }
    let active = true;
    setLoadingVillages(true);
    fetchWilayahJson(
      `https://www.emsifa.com/api-wilayah-indonesia/api/villages/${selectedDistId}.json`
    )
      .then((list) => {
        if (active) setVillages(sortWilayahByName(list));
      })
      .catch(() => {
        if (active) setVillages([]);
      })
      .finally(() => {
        if (active) setLoadingVillages(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDistId]);

  const matchedVillage = villages.find(
    (v) => v.name.toLowerCase() === kelurahan.trim().toLowerCase()
  );
  const kelurahanSelectValue = matchedVillage ? matchedVillage.name : kelurahan;

  return (
    <>
      <div>
        <label className={labelClassName}>Provinsi {required ? '*' : ''}</label>
        <select
          required={required && !provinsi.trim()}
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
        <label className={labelClassName}>Kabupaten / Kota {required ? '*' : ''}</label>
        <select
          required={required && Boolean(selectedProvId) && !kabupaten.trim()}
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
            {loadingRegencies
              ? 'Memuat Kabupaten/Kota...'
              : kabupaten && !selectedRegId
                ? kabupaten
                : 'Pilih Kabupaten/Kota...'}
          </option>
          {regencies.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClassName}>Kecamatan {required ? '*' : ''}</label>
        <select
          required={required && Boolean(selectedRegId) && !kecamatan.trim()}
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
            {loadingDistricts
              ? 'Memuat Kecamatan...'
              : kecamatan && !selectedDistId
                ? kecamatan
                : 'Pilih Kecamatan...'}
          </option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClassName}>Kelurahan / Desa {required ? '*' : ''}</label>
        <select
          required={required && Boolean(selectedDistId) && !kelurahan.trim()}
          value={kelurahanSelectValue}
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
          <option value="">
            {loadingVillages ? 'Memuat Kelurahan/Desa...' : 'Pilih Kelurahan/Desa...'}
          </option>
          {kelurahan && !matchedVillage && <option value={kelurahan}>{kelurahan}</option>}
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
