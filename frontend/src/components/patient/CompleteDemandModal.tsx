import { useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import type { Call } from '../../types/Dashboard';

interface CompleteDemandModalProps {
  demand: Call;
  onClose: () => void;
  onConfirm: (demandId: string, coren: string) => Promise<{ ok: boolean; error?: string }>;
}

const VALID_COREN_CHARS = /^[A-Za-z0-9.\-/\s]+$/;

export function CompleteDemandModal({ demand, onClose, onConfirm }: CompleteDemandModalProps) {
  const [coren, setCoren] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

  const validateCoren = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      return 'Informe o COREN do profissional que realizou o atendimento.';
    }
    if (!VALID_COREN_CHARS.test(trimmed)) {
      return 'O COREN contém caracteres inválidos.';
    }
    const digitsCount = (trimmed.match(/\d/g) || []).length;
    if (digitsCount < 4) {
      return 'Informe um número de COREN válido (mínimo de 4 dígitos).';
    }
    return null;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    const validationError = validateCoren(coren);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const result = await onConfirm(demand.id, coren.trim());
      if (result.ok) {
        onClose();
        return;
      }

      setError(result.error ?? 'Não foi possível confirmar o atendimento.');
    } catch {
      setError('Erro de conexão ao confirmar o atendimento. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-primary-dark/60 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-demand-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-xl bg-white p-5 text-primary-dark shadow-2xl ring-1 ring-primary-light"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary-light text-secondary-dark">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h2 id="confirm-demand-title" className="text-base font-black text-primary-dark">
                Confirmar atendimento
              </h2>
              <p className="text-xs font-medium text-primary-dark/65">
                Registro obrigatório para auditoria
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-md p-1 text-primary-dark/50 transition hover:bg-primary-light/50 hover:text-primary-dark disabled:opacity-50"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 rounded-lg border border-primary-light bg-primary-light/30 px-3 py-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-primary-dark/60">
            Demanda atendida
          </p>
          <p className="text-sm font-black text-primary-dark">{demand.type}</p>
          {demand.observation && (
            <p className="mt-1 text-xs font-semibold text-primary-dark/75">{demand.observation}</p>
          )}
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-4 space-y-3">
          <div>
            <label
              htmlFor="coren-input"
              className="block text-xs font-bold text-primary-dark"
            >
              COREN do profissional que atendeu
            </label>
            <input
              id="coren-input"
              type="text"
              value={coren}
              onChange={(event) => {
                setCoren(event.target.value);
                if (error) setError(null);
              }}
              placeholder="Ex: COREN-RS 123456"
              maxLength={50}
              autoFocus
              disabled={submitting}
              className="mt-1.5 w-full rounded-lg border border-primary-light bg-white px-3 py-2.5 text-sm font-bold text-primary-dark placeholder:font-medium placeholder:text-primary-dark/40 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
            />
            {error && (
              <p className="mt-1.5 text-xs font-bold text-accent-dark" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-primary-light bg-white px-4 py-2 text-xs font-bold text-primary-dark transition hover:bg-primary-light/40 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || !coren.trim()}
              className="rounded-lg bg-secondary px-4 py-2 text-xs font-black text-white transition hover:bg-secondary-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Confirmando...' : 'Confirmar atendimento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
