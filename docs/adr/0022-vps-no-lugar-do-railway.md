# ADR 0022: VPS como hospedagem contínua, no lugar do Railway

- Status: aceito (substitui, no ADR 0001, o Railway como hospedagem contínua)
- Data: 2026-12-30

## Contexto

O ADR 0001 previa o app sempre no ar no Railway. A plataforma cuida de HTTPS,
rede e banco, mas cobra pelo uso e esconde justamente o que este projeto quer
ensinar: Linux, rede, proxy reverso, backup e deploy. A imagem Docker, o
Compose e a migração como passo separado já existem e servem de base para
rodar em qualquer máquina.

## Decisão

- **Uma VPS com Ubuntu LTS e Docker Compose** hospeda API, worker, Postgres e
  Redis. A Contabo é o provedor previsto; nada no código depende dela.
- **Contratação perto da etapa 10**, no menor prazo disponível: antes disso a
  máquina ficaria parada.
- **Arquivos continuam no Cloudflare R2**, fora da VPS.
- **A imagem é gerada no GitHub Actions** para a arquitetura da VPS, porque o
  Mac de desenvolvimento gera imagens ARM.
- **A AWS sob demanda com Terraform não muda.**

## Consequências

- Custo mensal fixo e conhecido, com espaço para a stack de observabilidade.
- Passam a ser nossos: HTTPS, firewall, acesso por SSH, atualizações do
  sistema, monitoramento e backup. Entram no critério de pronto da etapa 10.
- A VPS é um ponto único de falha: se cair, o app sai do ar. Aceitável para
  portfólio; a versão com alta disponibilidade é estudada na AWS.
- O backup do Postgres precisa de uma cópia fora da VPS, com restauração
  testada.
- As menções ao Railway nos ADRs anteriores ficam como registro da época.
