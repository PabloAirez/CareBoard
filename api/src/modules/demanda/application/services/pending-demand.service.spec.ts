import { BadRequestException } from '@nestjs/common';
import { PendingDemandService } from './pending-demand.service';

describe('PendingDemandService - completeDemand', () => {
  const createService = () => {
    const demandaRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
    };
    const tipoDemandaRepository = {};
    const statusDemandaRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(),
    };
    const internacaoRepository = {};
    const leitoRepository = {};
    const pacienteRepository = {};
    const statusInternacaoRepository = {};

    const service = new PendingDemandService(
      demandaRepository as any,
      tipoDemandaRepository as any,
      statusDemandaRepository as any,
      internacaoRepository as any,
      leitoRepository as any,
      pacienteRepository as any,
      statusInternacaoRepository as any,
    );

    return { service, demandaRepository, statusDemandaRepository };
  };

  it('throws BadRequestException when COREN is empty or invalid', async () => {
    const { service, demandaRepository } = createService();

    await expect(service.completeDemand(1, '')).rejects.toThrow(BadRequestException);
    await expect(service.completeDemand(1, '   ')).rejects.toThrow(BadRequestException);
    await expect(service.completeDemand(1, '123')).rejects.toThrow(BadRequestException);
    expect(demandaRepository.findOne).not.toHaveBeenCalled();
  });

  it('persists normalized COREN and attendance timestamp when completing a demand', async () => {
    const { service, demandaRepository, statusDemandaRepository } = createService();

    const demanda = {
      id: 42,
      internacaoId: 10,
      tipoDemandaId: 1,
      statusDemandaId: 1,
      dataHoraSolicitacao: new Date('2026-11-22T20:00:00Z'),
      dataHoraAtendimento: null,
      atendidoPorUsuarioId: null,
      corenAtendimento: null,
      observacao: null,
      tipoDemanda: { descricao: 'Enfermeira' },
      statusDemanda: { descricao: 'pendente' },
      internacao: {
        leitoId: 5,
        pacienteId: 9,
        leito: { numero: '101', unidadeId: 2 },
        paciente: { nome: 'J.S' },
      },
    };

    demandaRepository.findOne.mockResolvedValue(demanda);
    statusDemandaRepository.findOne.mockResolvedValue({ id: 2, descricao: 'atendida' });
    demandaRepository.save.mockImplementation(async (entity: any) => entity);

    const result = await service.completeDemand(42, '  coren-rs 123456  ');

    expect(demandaRepository.save).toHaveBeenCalledTimes(1);
    expect(demanda.corenAtendimento).toBe('COREN-RS 123456');
    expect(demanda.dataHoraAtendimento).toBeInstanceOf(Date);
    expect(result).not.toBeNull();
    expect(result?.attendedByCoren).toBe('COREN-RS 123456');
    expect(result?.attendedAt).toBeInstanceOf(Date);
    expect(result?.status).toBe('atendida');
  });
});
