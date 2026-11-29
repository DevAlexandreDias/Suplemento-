/**
 * Dados da loja. Tudo marcado como "a preencher" precisa vir do cliente
 * antes de publicar: contato, CNPJ, endereço, redes e políticas.
 */
export const store = {
  name: 'Ímpeto Nutrição Esportiva',
  demo: true,
  whatsapp: '(00) 00000-0000',
  email: 'atendimento@exemplo.com.br',
  hours: 'Segunda a sexta, 9h às 18h',
  cnpj: '00.000.000/0000-00',
  address: 'Endereço a preencher',
  socials: ['Instagram', 'TikTok', 'YouTube'],
}

export const policies = [
  { slug: 'trocas-e-devolucoes', title: 'Trocas e devoluções' },
  { slug: 'entrega', title: 'Entrega e prazos' },
  { slug: 'pagamento', title: 'Formas de pagamento' },
  { slug: 'privacidade', title: 'Política de privacidade' },
  { slug: 'termos', title: 'Termos de uso' },
] as const
