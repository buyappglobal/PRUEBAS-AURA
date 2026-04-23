import React, { useState, useEffect } from 'react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Settings, Save, Loader2, Radio, Music } from 'lucide-react';

interface ServiceConfigPanelProps {
  clientId: string;
}

export default function ServiceConfigPanel({ clientId }: ServiceConfigPanelProps) {
  const [loading, setLoading] = useState(false);
  const [serviceType, setServiceType] = useState('CIRCADIAN');
  const [serviceConfig, setServiceConfig] = useState<any>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      setLoading(true);
      try {
        const clientDoc = await getDoc(doc(db, 'clientes', clientId));
        if (clientDoc.exists()) {
          const data = clientDoc.data();
          setServiceType(data.serviceType || 'CIRCADIAN');
          setServiceConfig(data.serviceConfig || {});
        }
      } catch (err) {
        console.error("Error loading service config:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, [clientId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateDoc(doc(db, 'clientes', clientId), {
        serviceType,
        serviceConfig
      });
      alert('Configuración guardada correctamente');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `clientes/${clientId}`);
      alert('Error al guardar la configuración');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-4 text-center text-white/50"><Loader2 className="animate-spin mx-auto" /></div>;

  return (
    <div className="space-y-6 rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl">
      <div className="flex items-center gap-3">
        <Settings className="text-white/60" size={20} />
        <h3 className="text-lg font-bold uppercase tracking-widest">Configuración del Motor de Audio</h3>
      </div>

      <div className="space-y-4">
        <label className="block text-xs font-bold uppercase tracking-widest text-white/50">Tipo de Motor</label>
        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={() => setServiceType('CIRCADIAN')}
            className={`p-4 rounded-xl border transition-all ${serviceType === 'CIRCADIAN' ? 'bg-white/10 border-white/40' : 'bg-black/20 border-white/5 hover:bg-black/40'}`}
          >
            <Music className="mx-auto mb-2" />
            <span className="block text-xs font-bold uppercase">Circadiano</span>
          </button>
          <button
            onClick={() => setServiceType('RADIO')}
            className={`p-4 rounded-xl border transition-all ${serviceType === 'RADIO' ? 'bg-white/10 border-white/40' : 'bg-black/20 border-white/5 hover:bg-black/40'}`}
          >
            <Radio className="mx-auto mb-2" />
            <span className="block text-xs font-bold uppercase">Radio / Stream</span>
          </button>
        </div>
      </div>

      {serviceType === 'RADIO' && (
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-widest text-white/50">URL del Stream (MP3)</label>
          <input
            type="text"
            className="w-full rounded-xl bg-black/40 border border-white/10 p-3 text-sm focus:border-white/20 focus:outline-none"
            value={serviceConfig.streamUrl || ''}
            onChange={(e) => setServiceConfig({ ...serviceConfig, streamUrl: e.target.value })}
            placeholder="https://radio.ejemplo.com/stream.mp3"
          />
        </div>
      )}

      {serviceType === 'CIRCADIAN' && (
        <div className="space-y-4">
          <label className="block text-xs font-bold uppercase tracking-widest text-white/50">Perfil Circadiano</label>
          <select
            className="w-full rounded-xl bg-black/40 border border-white/10 p-3 text-sm focus:border-white/20 focus:outline-none"
            value={serviceConfig.circadianProfileId || 'DEFAULT'}
            onChange={(e) => setServiceConfig({ ...serviceConfig, circadianProfileId: e.target.value })}
          >
            <option value="DEFAULT">Modo Estándar</option>
            <option value="RELAX">Modo Relax (Chillout)</option>
            <option value="ENERGY">Modo Energía (Activo)</option>
          </select>
          <div className="text-xs text-white/40 italic">
            El perfil seleccionado ajustará automáticamente las carpetas de música que suena según la hora del día.
          </div>
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={saving}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 font-bold text-black transition-all hover:bg-white/90 disabled:opacity-50"
      >
        {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
        Guardar Configuración
      </button>
    </div>
  );
}
