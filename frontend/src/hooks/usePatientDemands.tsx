import { useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import type { Call, CallPriority } from '../types/Dashboard';

const API_URL = import.meta.env.VITE_API_URL || 'https://hub.hsjeronimo.com.br';

interface PendingDemand {
  id: number;
  admissionId: number;
  bedId: number | null;
  bedNumber: string | null;
  unitId?: number | null;
  type: string;
  priority: CallPriority;
  requestedAt: string;
  observation?: string | null;
}

const toCall = (demand: PendingDemand): Call => ({
  id: String(demand.id),
  bedId: demand.bedId ?? 0,
  bedNumber: demand.bedNumber,
  type: demand.type,
  priority: demand.priority,
  time: new Date(demand.requestedAt),
  observation: demand.observation ?? null,
});

export function usePatientDemands(admissionId?: number, bedId?: number, bedNumber?: string) {
  const [demands, setDemands] = useState<PendingDemand[]>([]);

  useEffect(() => {
    const socket = io(API_URL);

    socket.on('demand:pending:list', (pendingDemands: PendingDemand[]) => {
      setDemands(pendingDemands);
    });

    socket.on('demand:pending:new', (pendingDemand: PendingDemand) => {
      setDemands((currentDemands) => {
        if (currentDemands.some((demand) => demand.id === pendingDemand.id)) {
          return currentDemands;
        }

        return [pendingDemand, ...currentDemands];
      });
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const activeDemands = useMemo(() => {
    return demands
      .filter((demand) => {
        if (admissionId && demand.admissionId === admissionId) return true;
        if (bedId && demand.bedId === bedId) return true;
        if (bedNumber && demand.bedNumber === bedNumber) return true;
        return false;
      })
      .map(toCall);
  }, [admissionId, bedId, bedNumber, demands]);

  const createDemand = useCallback(async (type: string) => {
    const hasActiveDemand = activeDemands.some((demand) => demand.type === type);
    if (hasActiveDemand) return false;

    const response = await fetch(`${API_URL}/api/demands`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        admissionId: admissionId ?? undefined,
        bedId: bedId ?? undefined,
        bedNumber: bedNumber ?? undefined,
        type,
      }),
    });

    return response.ok;
  }, [activeDemands, admissionId, bedId, bedNumber]);

  const completeDemand = useCallback(async (demandId: string, coren: string) => {
    const response = await fetch(`${API_URL}/api/demands/${demandId}/complete`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ coren: coren.trim() }),
    });

    if (!response.ok) {
      let error = 'Não foi possível confirmar o atendimento da demanda.';
      try {
        const data = await response.json();
        if (Array.isArray(data?.message) && data.message.length > 0) {
          error = String(data.message[0]);
        } else if (typeof data?.message === 'string' && data.message.trim()) {
          error = data.message;
        }
      } catch {
        // fallback message
      }

      return { ok: false as const, error };
    }

    return { ok: true as const };
  }, []);

  return {
    demands: activeDemands,
    createDemand,
    completeDemand,
  };
}
