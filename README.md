# DeskFlow — HelpDesk & Gestão de Chamados de TI

Sistema fullstack de suporte e gestão de chamados de TI construído com **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Recharts**, **Zod** e **Supabase** (PostgreSQL, Auth, Realtime e Storage), com interface clean em **Dark & Light Mode** inspirada no Linear.

## Principais Funcionalidades

- **Acesso Demo em 1 Clique (para recrutadores):** botões prontos para testar imediatamente como **Técnico (TI)** ou **Cliente**, além de login e cadastro real com e-mail e senha.
- **Dashboard Analítico (`/dashboard`):** KPIs de chamados abertos, em atendimento, cumprimento de SLA (%), tempo médio de resolução, 3 gráficos interativos (Status, Prioridade e Categoria) e fila crítica por vencimento de SLA.
- **Central de Chamados (`/tickets`):** protocolo sequencial automático (`DF-1001`), busca textual, filtros combinados (status, prioridade, categoria e escopo), indicadores visuais de SLA e **exportação para CSV**.
- **Detalhe do Chamado em Tempo Real (`/tickets/[id]`):**
  - Chat ao vivo via **Supabase Realtime** (`postgres_changes`);
  - **Notas internas** visíveis exclusivamente para técnicos (garantido no PostgreSQL via RLS);
  - Upload e download de anexos (`PNG`, `JPG`, `WEBP` e `PDF` até 4 MB) em **bucket privado** com **URLs assinadas de 60 segundos**;
  - Timeline automática de auditoria (`ticket_activity`).

## Arquitetura de Segurança

- **Row Level Security (RLS)** habilitado em todas as tabelas (`profiles`, `tickets`, `ticket_messages`, `ticket_attachments`, `ticket_activity`) e em `storage.objects`.
- **Schema `private` não exposto na Data API** para funções `SECURITY DEFINER` (`is_staff()`, triggers de SLA, auditoria e proteção contra escalonamento de papel).
- **Zero confiança em `user_metadata`** para decisões de autorização (papéis `client`/`agent`/`admin` ficam exclusivamente em `public.profiles` protegidos por trigger).
- **Proteção contra CSV Formula Injection** na exportação de relatórios.
- **Validação estrita com Zod** e **rate limit** em todas as Server Actions.
- **HTTP Security Headers** configurados em `next.config.ts` (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).

## Stack Tecnológica

| Camada | Tecnologia |
| :--- | :--- |
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| Estilização | Tailwind CSS v4 + Dark/Light Mode + Lucide Icons |
| Gráficos | Recharts |
| Backend / Banco | Supabase (PostgreSQL 17 + RLS + Triggers) |
| Autenticação | Supabase Auth (`@supabase/ssr` + `proxy.ts`) |
| Tempo Real & Arquivos | Supabase Realtime + Storage Privado |
| Validação | Zod |

## Executar Localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie `.env.example` para `.env.local` e preencha as credenciais do seu projeto Supabase.
3. Execute o schema em `supabase/schema.sql` no SQL Editor do Supabase.
4. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
