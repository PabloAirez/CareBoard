import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class CompleteDemandDto {
  @IsString({ message: 'O COREN deve ser informado.' })
  @IsNotEmpty({ message: 'O COREN é obrigatório para confirmar o atendimento.' })
  @MaxLength(50, { message: 'O COREN deve ter no máximo 50 caracteres.' })
  @Matches(/^\s*[A-Za-z0-9.\-/\s]+\s*$/, {
    message: 'Informe um COREN válido.',
  })
  @Matches(/(?:\D*\d){4,}/, {
    message: 'Informe um número de COREN válido (mínimo de 4 dígitos).',
  })
  coren!: string;
}
