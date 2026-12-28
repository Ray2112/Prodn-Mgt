# FMO - Moagem de Milho (antes Prodn-Mgt) · v2.38.2

> **v2.38.2 (24-12-2026):** Reclamações — «Importar formulário» aceita também um ficheiro diário do Dropbox (.json) e traz de volta as reclamações que faltam na app, com a identificação original.
>
> **v2.38.1 (23-12-2026):** mudança segura de computador — depois de «Trazer os dados de volta» noutro computador, o antigo avisa para não registar e deixa de enviar. «Enviar agora» actualiza sempre a cópia de segurança.
>
> **v2.38.0 (23-12-2026):** fecho do turno — no logout cada separador (Paragens, Grão, Produtos, CQ, Manutenção, FSSC, trabalhos) tem de estar completo ou levar % feito e motivo; esses pontos aparecem ao turno seguinte como «Pontos em aberto». Login do turno usa as leituras das balanças do logout anterior. Avarias: máquina e tipo de avaria (sem n.º de técnicos). Rolos: fila de espera primeiro, registo de todos os rolos com histórico de reestriagem até ser abatido, iniciar vários rolos de uma vez. FSSC: separador «Consumíveis» (materiais de limpeza, % do mínimo, aviso). Reclamações: 2 anos (abertas e fechadas), importação de PDF. Manutenção: importar ordem de compra ou lista em PDF ou Excel, com artigos novos para o catálogo e análise das compras. Grão: sem «data de enchimento»; retenção só quando houver. Cópia semanal no Dropbox e limpeza de leituras antigas (ver Definições).
> *EN:* shift close — at logout each tab (Stoppages, Grain, Products, QC, Maintenance, FSSC, jobs) must be complete or carry % done and a reason; these show to the next shift as “Open points”. Shift login uses the previous logout scale readings. Breakdowns: machine and breakdown type (no technician count). Rolls: queue first, register of every roll with fluting history until discarded, start several rolls at once. FSSC: “Consumables” tab (cleaning materials, % of minimum, alert). Complaints: 2 years (open and closed), PDF import. Maintenance: import a purchase order or list from PDF or Excel, new items into the catalogue, purchases analysis. Grains: no “date filled”; hold only when there is one. Weekly Dropbox copy and clearing of old readings (see Settings).

> **v2.37.0 (22-12-2026):** reclamações com vários motivos; Definições abrem sem PIN com a sessão de Início activa (função com direito); limpeza inicia/pára sem login de turno nem ordem; WhatsApp: cor e grau da fuba (da mensagem, ex. «Fuba Amarela 1», ou escolhidos), humidade do milho sem ordem grava-se como amostra de grão; colar do WhatsApp nas amostras de grão; rodapé só com o número da versão; Produtos: produto e cor numa só lista (ex.: «Fuba Amarela 2»).
> *EN:* complaints take several reasons; Settings open without a PIN during an active Home session (allowed role); cleaning starts/stops with no shift login or job; WhatsApp: fuba colour and grade (from the message, e.g. “Fuba Amarela 1”, or picked), maize moisture with no job saved as a grain sample; WhatsApp paste in grain samples; footer shows only the version number; Products: one list with product and colour together (e.g. “Fuba Amarela 2”).

> **v2.36.0 — Definições só para o Administrador (até haver PIN de Administrador, abrem com PIN de topo). Reclamações: botão «Corrigir» (só Chief Miller, Head Miller, Production Manager ou Administrador, com motivo; fica o histórico) e «Importar formulário (Excel)» do RO.SGQI.045.01. Consumíveis → Encomendas: «Importar ordem de compra (PDF)» — cada artigo passa a encomenda depois de conferir (o stock não muda). Botão «Actualizar» no topo: envia os registos, traz plano, horas dos rolos e silos da Dropbox e carrega a versão nova.**
>
> *EN:* v2.36.0 — Settings for the Administrator only (until an Administrator PIN is set, a top PIN opens them). Complaints: "Correct" button (Chief Miller, Head Miller, Production Manager or Administrator only, with a reason; history kept) and "Import form (Excel)" for RO.SGQI.045.01. Consumables → Orders: "Import purchase order (PDF)" — each item becomes an order after checking (stock unchanged). "Update" button at the top: sends records, fetches plan, roll hours and silos from Dropbox and loads the new version.

> **v2.35.0 — Tudo o que se grava entre o login e o logout do turno pertence a esse turno, seja qual for a hora (todos os separadores: produção, CQ, manutenção, FSSC). Sem turno aberto, conta a hora. Uma correcção de amostra fica no turno da amostra original. Uma paragem pendente no logout continua a passar ao turno seguinte.**
>
> *EN:* Everything saved between shift login and logout belongs to that shift, whatever the time (all tabs: production, QC, maintenance, FSSC). With no open shift, the clock decides. A sample correction stays in the original sample's shift. A stoppage left pending at logout still moves to the next shift.
>
> **Também em v2.35.0 (18-12 tarde): Início com painel (extracção, B1 vs objectivo, eficiência de marcha, CQ dentro da especificação, gráficos de 7 dias; dados do pipeline diário, SCADA senão OEE). Sessão bloqueia após 10 min sem uso. Produtos: fuba transferida = quantidade do dia anterior + produzido (OEE/SCADA, senão balanças) − quantidade de hoje. Reestriagem: ao escolher a passagem, a especificação da tabela de estrias aparece preenchida. FSSC: produtos das reclamações com a cor. Relatórios: «% das actividades planeadas concluídas».**
>
> *EN:* Also in v2.35.0 (18-12 afternoon): Home dashboard (extraction, B1 vs target, run efficiency, QC within spec, 7-day charts; from the daily pipeline, SCADA else OEE). Session locks after 10 min idle. Products: fuba transferred = previous day quantity + produced (OEE/SCADA, else scales) − today’s quantity. Roll fluting: choosing the passage fills its fluting-table specification. FSSC: complaint products include the colour. Reports: "% of planned activities completed".

> **v2.34.0 — Sessão termina após 5 min sem uso (antes 30). Paragens: hora de início e estado «Em curso» ou «Terminada»; uma paragem em curso tem botão «Terminar» e, no logout, escolhe-se «Terminada» (com hora de fim) ou «Pendente», que passa ao turno seguinte como paragem em curso. «Ordens concluídas» mostra as últimas 10 corridas concluídas com os números de cada corrida (início → fim, duração, grão real/planeado, produto esperado, bins no fecho). Grão: milho limpo = leitura D/M de ontem + recebido dos silos (descargas da app Silos) − leitura de hoje, comparado com a balança Clean; B1 das balanças; reconciliação C/M retirada. Produtos: fuba transferida = abertura (leitura da manhã) + produzido (Flour 1 + Flour 2) − fecho (leitura da manhã seguinte), comparada com as saídas registadas. CQ: colar do WhatsApp pede as bins; mistura de bins D/M pede a % de cada bin (soma 100 %).**
>
> *EN:* Session ends after 5 min idle (was 30). Stoppages: start time and status "In progress" or "Done"; a stoppage in progress has a "Finish" button and at logout it is either "Done" (with finish time) or "Pending", which moves to the next shift as a stoppage in progress. "Completed jobs" shows the last 10 completed runs with each run's figures (start → end, duration, grain actual/planned, expected product, bins at close). Grain: maize cleaned = yesterday's D/M reading + received from the silos (Silos app discharges) − today's reading, checked against the Clean scale; B1 from the scales; C/M reconciliation removed. Products: fuba transferred = opening (morning reading) + produced (Flour 1 + Flour 2) − closing (next morning's reading), checked against recorded dispatches. QC: WhatsApp paste asks for the bins; a D/M bin blend asks for each bin's % (total 100 %).

> **v2.33.0 — Produção → Produtos: novo cartão «Fuba que saiu das bins (por dia)»: o que saiu das bins de produto em cada dia de produção, por destino e por produto, com abertura + entrada − saída = esperado, comparado com a leitura de fecho (diferença). Sem leitura não há cálculo. Leitura das bins (mergulho) pede PIN para gravar. CQ: depois de gravar uma amostra, os campos ficam limpos para a amostra seguinte. Amostragem do milho D/M → C/M: pode marcar várias bins D/M (mistura) e regista a hora da amostragem.**
>
> *EN:* Production → Products: new "Fuba out of the bins (per day)" card: what left the product bins each production day, by destination and by product, with opening + in − out = expected, checked against the closing reading (difference). No reading, no calculation. Bin dip readings need a PIN to save. QC: after a sample is saved, the fields clear for the next sample. Maize sampling D/M → C/M: several D/M bins can be ticked (blend) and the sampling time is recorded.
>

> **v2.32.1 — O logout já não exige a leitura das bins D/M e C/M (lêem-se uma vez por dia, no turno da manhã); no logout só entram as leituras das balanças.**
>
> *EN:* Logout no longer requires a D/M and C/M bin reading (the bins are read once a day, on the morning shift); only the scale readings are entered at logout.
>

> **v2.32.0 — Turno: novo cartão «Reconciliação do turno — bins D/M e C/M» (no logout e no Excel do turno). D/M: início + recebido dos silos − Limpeza − Impurezas = esperado; C/M: início + Limpeza − B1 = esperado; comparado com a leitura das bins no fim. Totais por tipo e grau e movimento de cada bin. Usa a leitura das bins mais recente antes do login e a mais recente até ao logout. Login de turno: as leituras iniciais das balanças vêm já preenchidas com as finais do logout do turno anterior (podem ser corrigidas). O logout só grava depois de lidas as bins D/M e C/M nesse turno (separador Milho).**
>
> *EN:* Shift: new "Shift reconciliation — D/M and C/M bins" card (at logout and in the shift Excel). D/M: start + received from silos − Cleaning − Screenings = expected; C/M: start + Cleaning − B1 = expected; checked against the bin reading at the end. Totals by type and grade and movement of each bin. Uses the latest bin reading before login and the latest up to logout. Shift login: the initial scale readings are pre-filled with the final readings from the previous shift logout (they can be corrected). Logout only saves once the D/M and C/M bins have been read during the shift (Maize tab).
>

> **v2.31.0 — Gravar pede sempre o PIN, mesmo com sessão em Início (a caixa do PIN do logout já não desaparece). O que se escreve fica no ecrã até «Cancelar» ou até gravar com sucesso; «Cancelar» junto de cada Gravar. Silos de produto: o produto aparece com a cor (ex.: «Fuba 1 · Branco»); saem as colunas Tipo e Grau (o grau é o do produto); «Definir produto» também pede a cor; total por produto e cor. Paragens: novo campo obrigatório «Actividade parada» (Transferência / Limpeza / Produção), com total por actividade.**
>
> *EN:* Every Save asks for the PIN, even when logged in on Home (the logout PIN box no longer disappears). Typed figures stay on screen until Cancel or a successful save; Cancel next to every Save. Product bins: the product shows with its colour (e.g. "Fuba 1 · Branco"); Type and Grade columns removed (grade comes from the product); "Set product" also asks for the colour; totals by product and colour. Stoppages: new required "Activity stopped" field (Transfer / Cleaning / Production), with totals by activity.
>

> **v2.30.0 — Nova função Administrador (PIN próprio, faz tudo o que os quatro de cima fazem). Com PIN de Administrador definido, só ele vê e altera o quadro dos PIN em Definições e repõe qualquer PIN sem o antigo. Telemóveis já em uso ficam como estavam até se definir o PIN de Administrador (pede o PIN do Chief Miller). CQ 1–4. Início: as secções sem direito aparecem em letra clara (sem «altera / só leitura»). Turno: botões «Iniciar limpeza» / «Terminar limpeza» (o mesmo registo da área Limpeza em «Em marcha»). Enter depois do PIN entra (Início e Definições).**
>
> *EN:* New Administrator role (own PIN, can do everything the top four can). Once an Administrator PIN is set, only the Administrator sees and changes the PIN table in Settings and can reset any PIN without the old one. Phones already in use keep working as before until the Administrator PIN is set (needs the Chief Miller PIN). QC 1–4. Home: sections outside the role show in light text (no "can edit / read only"). Shift: "Start cleaning" / "Stop cleaning" buttons (same record as the Cleaning area in "In operation"). Enter after the PIN logs in (Home and Settings).
>
> **v2.29.0 — Início volta: idioma, sessão (função + PIN) e resumo da semana (objectivo, B1, % e paragens; OEE % «sem dados» até o pipeline o enviar). Com sessão iniciada os registos não pedem PIN; as secções fora da função ficam só leitura; a sessão termina ao fim de 30 min sem uso ou na mudança de turno. Novas funções CQ 1 e CQ 2 (só Controlo de Qualidade). Amostra horária para várias bins de destino (uma rejeição retém todas). Paragens: total por categoria no turno. Relatório do turno: primeira folha «Resumo». Reter / libertar bins e Definições continuam a pedir o PIN (Zhax, 03–08-12-2026).**
>
> *EN:* Home is back: language, session login (role + PIN) and week-to-date summary (target, B1, %, stoppages; OEE % shows "no data" until the pipeline sends it). While logged in, records ask no PIN; sections outside the role are read only; the session ends after 30 min idle or at the shift change. New roles QC 1 and QC 2 (Quality Control only). Hourly QC sample can go to several destination bins (a reject holds them all). Stoppages: total by category for the shift. Shift report: first sheet "Summary". Bin hold / release and Settings still ask for the PIN.
>

> **v2.28.0 — Definições só com PIN (Supervisor ou acima); Produtos: sem «Zero», Quantidade e Definir conteúdo passam para Definições; todos os ecrãs pedem só «PIN»; reter bin no CQ com PIN e nota opcional; libertar exige motivo escrito (Zhax, 03/04-12-2026).**
>
> *EN:* Settings opens only with a Supervisor-or-above PIN; Products: Zero removed, Quantity and Set content moved to Settings (shift leaders no longer reach them); every screen asks only for "PIN"; QC bin hold = PIN + optional note; release needs a written reason.
>

> **v2.27.0 — Ronda 3: «Introduza o PIN» sem n.º de caracteres; «Se Outro»; plansifter com lista de várias máquinas; arranque de reprocessamento (hora, sacos, secção pneumática); só a última ordem fechada; campo Duração nas paragens e avarias; amostragem do milho no CQ; sem notas SA R.63; cor da fuba realçada. Amostra de milho não conforme: o Supervisor ou acima retém e liberta a bin D/M com o PIN, na própria tabela.
>
> *EN:* Round 3: "Enter PIN" without character count; "If Other"; plansifter multi-machine dropdown; re-processing start (time, bags, pneumatic section); only the last closed job; Duration field on stoppages and breakdowns; maize sampling in QC; SA R.63 notes removed; fuba colour highlighted. Non-conforming maize sample: Supervisor or above holds and releases the D/M bin with their PIN, from the sample table.
>
> **v2.26.0 — Consumíveis: o consumo registado (registo de consumível e material usado num trabalho) sai do stock automaticamente; anular o registo devolve o stock.
>
> *EN:* Consumables: recorded usage (consumable record and material used on a job) comes off stock automatically; voiding the record puts it back.
>
> **v2.25.0 — FSSC e Relatórios (Zhax, 26-11-2026).** FSSC: sem a descrição da certificação no topo. Relatórios: no fim de cada tipo (Produção, CQ, Manutenção, FSSC) o resumo dos últimos 7 dias de produção até ao dia escolhido, com totais; na Produção também as transferências de grão e as ordens fechadas nesses 7 dias (antes no Turno e no Grão).
>
> *EN:* FSSC: certification description removed from the top. Reports: each type ends with a 7-day summary up to the chosen day, with totals; Production also lists grain transfers and the jobs closed in those 7 days.
>
> **v2.24.0 — Manutenção, 2.ª ronda (Zhax, 26-11-2026).** Turno: preventiva só em % do planeado até hoje (em atraso e feita); a lista só ao pedir; secção AVARIAS A ATENDER destacada no login e no login gravado. Avarias e intervenções mostram só a duração total; sem comentários nas avarias. Rolos: dois títulos grandes (REESTRIAGEM, TROCA DE ROLOS); a passagem escolhe-se em lista nos dois (obrigatória nos rolos à espera). Consumíveis: inventário com entradas (+) e saídas (−) que mudam o stock e a % do necessário bem visível (o necessário de cada artigo do catálogo só com PIN de Supervisor ou acima); encomendas com nome, descrição, quantidade, n.º Glose e comentário. O stock muda só com as entradas e saídas (os consumíveis gastos ficam como registo, Assumido).
>
> *EN:* Maintenance round 2. Shift: preventive shown as % of planned to date (overdue and done), list on request; prominent BREAKDOWNS TO ATTEND section. Breakdowns and interventions show total duration only; no comments on breakdowns. Rolls: two bold titles; passage dropdown for both re-fluting and roll change. Consumables: inventory with add (+) / remove (−) moves changing the stock and % of required (required per catalogue item, top-four PIN only); orders list with name, description, quantity, Glose no., comment. Stock only changes with +/− moves (usage stays a log, Assumed).
>
> **v2.23.0 — Controlo de Qualidade (Zhax, 26-11-2026).** No topo, as bins não conformes, retidas até à autorização (PIN) de Supervisor, Chief Miller, Head Miller ou Production Manager; reter outra bin à mão fica numa secção fechada. Amostra com cor do fubá (Branco/Amarelo) e bin de destino obrigatórias; resultado «Rejeitar» retém a bin de destino automaticamente («Aviso» só fica marcado, Assumido). Cor 1–5 mantém-se. As verificações do dia ficam em baixo numa tabela por produto que acumula, com a média acumulada de cada parâmetro e da cor; a lista detalhada fica fechada.
>
> *EN:* QC. Non-conforming bins at the top, released only with a Supervisor-or-above PIN. Each sample records fuba colour (white/yellow) and destination bin; a reject result puts that bin on hold automatically (warn is only flagged, Assumed). Colour 1–5 kept. Checks of the day accumulate at the bottom per product with cumulative averages.
>
> **v2.22.0 — Produção, 2.ª ronda (Zhax, 26-11-2026).** Manutenção de processo no login: plansifter (secções), filtros CF01–CF07, condutas de exaustão CF01–CF07, separadores CS01/CS02, despedregadores CT01/CT02 e turbo-peneiro CT-P, cada um com lista do equipamento (despedregadores e turbo-peneiro: limpar e serviço, dono). Em marcha só Sim/Não, sem hora. Ordens: só as 3 últimas fechadas (as restantes nos Relatórios, Assumido). Paragens: sem comentários, PIN obrigatório, a lista mostra só a duração calculada. Grão: tipo e grau em lista também nas C/M (só PIN de Supervisor ou acima); a retenção só se lê (vem do CQ); sem movimentos recentes. Produtos: tipo e grau em lista; retenções saem para o CQ.
>
> *EN:* Production round 2. Process maintenance at login per equipment group with a dropdown of units (CF01–CF07 filters and exhaust trunking, CS01/CS02 separators, CT01/CT02 dry-stoners, CT-P turbo-sifter). Running is Yes/No only. Only the last 3 closed orders shown. Stoppages without comments, PIN required, list shows the calculated duration only. Grain: C/M type and grade dropdowns like D/M; hold read-only from QC; no recent movements. Products: holds managed in QC.
>
> **v2.21.0 — FSSC: MTD, Acções em aberto, Reclamações de clientes, Formação (Zhax, 26-11-2026).** MTD: no topo o ano até à data (pontuação de cada mês; média dos meses fechados; mês aberto marcado como parcial), a pontuação do mês actual e o planeado vs feito do mês em % (requisitos avaliados, acções com prazo no mês concluídas, formações dadas, % feito dos logouts do dia); depois a avaliação do mês; os documentos e o histórico ficam dentro do MTD (documentos numa secção fechada). Acções em aberto: login do dia (PIN FSSC) com o planeado para o dia (tarefas e/ou acções em aberto escolhidas), necessidades (mão-de-obra, apoio do supervisor, consumíveis) e materiais de limpeza em stock com % de adequação = stock ÷ mínimo × 100 (lista pré-preenchida com o último login até chegar a lista na Dropbox); logout com % feito de cada item e comentários; depois a lista das acções. Reclamações e Formação com o mesmo cabeçalho (título, 4 indicadores, botão Novo).
>
> *EN:* FSSC tabs MTD, Open Actions, Customer Complaints, Training. MTD: year-to-date month scores and closed-month average, current month score, planned vs done % for the month; then the month grading; documents in a collapsed section. Open Actions: day login with planned items, requirements (manpower, supervisor support, consumables) and cleaning materials with % adequacy = stock ÷ minimum × 100; day logout with % per item and comments. Complaints and Training use the same header card.
>
> **v2.20.0 — Manutenção: Turno, Avarias, Rolos, Consumíveis (Zhax, 26-11-2026).** Turno: login do chefe de turno da manutenção (PIN) com a preventiva planeada para o turno (escolhida da lista; fica planeada na semana) e as avarias a atender (Moagem C ou D, descrição, consumíveis, n.º de técnicos sem nomes, hora prevista de fim); login gravado só de leitura; logout com % feito de cada item, comentários e PIN; preventiva a 100 % fica registada como feita; a preventiva em atraso só aparece no Turno. Avarias: como as paragens da Produção (tipo → código v3 pelo prefixo, início, fim, duração, intervenção, consumíveis usados, comentários). Rolos: Reestriagem (login/logout; rolos à espera com ID, especificação, diâmetro, estado normal/mau/abater; em reestriagem com início e fim; teste excelente/ok/mau/refazer — refazer volta à espera) e Troca de rolos (login/logout; trocas planeadas com a data registada, ficam até resolvidas; em troca com passagem, n.º de pessoas, hora prevista, comentários); o registo anterior das horas dos rolos fica numa secção fechada. Consumíveis: inclui o Catálogo. Separadores Preventiva e Notas retirados.
>
> *EN:* Maintenance tabs Shift, Breakdowns, Rolls, Consumables. Shift login by the maintenance shift leader with preventive planned for the shift and breakdowns to attend (Mill C/D, description, consumables, number of technicians, ETA); logout % per item (100 % preventive is recorded as done); overdue preventive shown only in Shift. Breakdowns like Production stoppages. Rolls: fluting (login/logout; awaiting with ID, spec, diameter, state; being fluted with start/finish; test excellent/ok/bad/re-do) and roll change (login/logout; planned until resolved; being changed with passage, people, ETA, comments); old roll-hours register kept in a collapsed section. Consumables includes the Catalogue.
>
> **v2.19.0 — Produção: Turno, Paragens, Grão, Produtos (Zhax, 26-11-2026).** Produção só com Turno, Paragens, Grão e Produtos. Turno: no login planeia-se a manutenção de processo (plansifter, filtros, separadores, condutas); as secções do plansifter só aparecem depois de escolher o plansifter, e entram no % feito do logout; o login gravado fica só de leitura; as ordens de produção estão no Turno; logout com notas de passagem de turno, que o turno seguinte vê antes do login; turno fechado fica só de leitura. Paragens: tipo Mecânica, Eléctrica, Processo, Planeada, Outra — Pxx Processo, Oxx Planeada, Axx Mecânica/Eléctrica (dono); «Outra» = P50, A50, O50 (Assumido); intervenção, consumíveis usados e comentários. Grão (junta Milho D/M e C/M): Bin | Espaço vazio (m) | Quantidade | Tipo | Grau | Data de enchimento | Retenção, sem textos pequenos; tipo Branco / Amarelo / Mistura; tipo e grau das D/M só com PIN de Supervisor ou acima, o chefe de turno só mede o espaço vazio; data de enchimento das D/M = última descarga recebida; C/M com tipo, grau e data da última ordem (limpeza: D/M usadas → C/M); total por grau. Produtos: Bin | Quantidade | Tipo (Branco/Amarelo) | Grau (1/2) | Data de enchimento | Retenção; o chefe de turno grava as quantidades; total por grau.
>
> *EN:* Production tabs Shift, Stoppages, Grain, Products. Process maintenance planned at login (plansifter sections only after picking plansifter), counted in the logout %; orders inside Shift; logout handover notes shown to the next shift; closed shift read-only. Stoppage types by code prefix (P Process, O Planned, A Mechanical/Electrical; Other = P50/A50/O50, Assumed) with intervention, consumables used and comments. Grain merged with D/M & C/M in the requested table; D/M type/grade only top four PINs; C/M type/grade/date from the last order; totals by grade. Products table with quantity, type, grade, date filled, hold; totals by grade.
>
> **v2.18.0 — Separadores e PIN por secção (Zhax, 26-11-2026).** Barra de baixo só com Produção, Controlo de Qualidade, Manutenção, FSSC, Relatórios e Definições (sem Início). Cada secção é só leitura; para alterar pede-se o PIN de quem tem direito: Production Manager, Head Miller, Chief Miller e Supervisor alteram tudo; chefes de turno da produção A–D só Produção e Controlo de Qualidade; novos chefes de turno da manutenção A–D só Manutenção; novos FSSC 1 e 2 só FSSC; Definições só os quatro de cima; Relatórios ninguém. Um PIN não pode repetir-se entre funções. Aprovações que pediam Supervisor ou Chief Miller aceitam agora os quatro de cima. Relatórios: Produção, Controlo de qualidade, Manutenção, FSSC; retirados «Diário completo» e o quadro «Resumo». **A partir desta versão `maint.js`, `maint-ui.js`, `fssc.js`, `fssc-ui.js` deixam de ser partilhados com a Silo Cereais** (dono, 26-11-2026: «Split»).
>
> *EN:* bottom bar Production, Quality Control, Maintenance, FSSC, Reports, Settings (no Home). Every section is read-only; changes need the PIN of a role with rights (PM, Head Miller, Chief Miller, Supervisor: all; production shift leaders A–D: Production and QC; new maintenance shift leaders A–D: Maintenance; new FSSC 1 and 2: FSSC; Settings: top four only; Reports: nobody). PINs must be unique per role. Reports: Production, QC, Maintenance, FSSC; "Full daily" and the "Summary" card removed. Maintenance and FSSC files are no longer shared with Grain Silos.
>
> **v2.17.0 — Só PIN, avisos em cada secção (Zhax, 17-11-2026).** Nenhum nome: cada registo pede só o PIN e grava o título da função. Logout só com PIN e com a lista do que falta (corrige o logout de turnos com login sem PIN, ex.: 16/11). Sem Ocorrências e Actividades no Turno; sacos reprocessados pedidos ao desligar o Reprocessamento (ou no logout). Balanças: Abertura, Fecho, Movimento e Total do dia numa só tabela. Bins C/M por mergulho: kg = (20 − D) × 4 500. Sem separadores Avisos e Registos: cada aviso aparece na sua secção; as amostras do dia estão em Amostra. Silos de produto: tabela de quantidades. Relatório: resumo por tipo e Excel. A janela já não traduz a app automaticamente.
>
> **v2.16.0 — PIN por função, em marcha, milho D/M e C/M (Zhax, 17-11-2026).** Todos os PIN antigos foram apagados; Definições → PIN: Production Manager, Head Miller, Chief Miller, Supervisor e os 4 chefes de turno, 4 caracteres; um PIN por definir grava-se livremente, mudar um PIN definido exige o PIN do Chief Miller. Login com Produção, Limpeza e Reprocessamento (Sim/Não, hora de início, comentário), que se mudam durante o turno; sem produção registada não há verificações horárias. Leituras das balanças com separadores Abertura e Fecho, movimento e total do dia. Novo separador Milho D/M e C/M: mergulhos e leituras com tipo e grau, totais por tipo e grau, reconciliação pelas balanças. Silos de produto: Quantidade e Zero por bin, sem bins D/M na leitura, destinos FEM, FRA, FCM, Big Bag, outro. Manutenção: lista de tarefas e vários trabalhos de preventiva escolhidos da lista no registo do turno.
>
> **v2.15.0 — Turno, manutenção e relatórios (Zhax, 16-11-2026).** O Diário de turno passou para o separador Turno (ocorrências, actividades, segurança). Login e logout só gravam com o PIN do chefe de turno. No logout indica-se o % feito de cada trabalho marcado no login. Nova secção Manutenção de processo (plansifter por secção, filtros, separadores, condutas de exaustão), editável em Definições → Produção. Os nomes vêm do login. Manutenção: o turno regista as tarefas (avarias com descrição; preventiva abre o separador Preventiva), sem nomes de técnicos; novo Catálogo de consumíveis (dimensões, descrição). Relatório: escolha do tipo (diário, CQ, produção, manutenção, FSSC do mês); «Enviar Excel» abre o menu de partilha e grava uma cópia em /Apps/Mill-CD/reports/. Retirados os textos de explicação dos ecrãs.
>
> **v2.14.0 — Reprocessamento em sacos por hora (Zhax, 16-11-2026).** A actividade «Reprocessamento» do Diário de turno pede o número de sacos e a hora de início e de fim (kg passa a opcional). O registo mostra a taxa: sacos por hora de reprocessamento ÷ 4, em % (ex.: 30 sacos das 22:00 às 06:00 = 93,8 %). Entra na pontuação do turno no relatório da equipa.
>
> *EN:* the "Reprocessing" activity asks for bags and start / end time (kg optional); the record shows bags per hour ÷ 4 as % (30 bags 22:00–06:00 = 93.8 %); used in the team report shift score.

> **v2.13.1 — Logótipo Carrinho no cabeçalho (Zhax, 15-11-2026).**
>
> *EN:* Carrinho logo in the header.

> **v2.13.0 — Release 5 (Zhax, 14-11-2026).**
> - **Novo nome:** FMO - Moagem de Milho (em inglês, FMO - Maize Mill). No ícone do telemóvel fica o nome em português.
> - **Logout do turno não desaparece:** um turno com login e sem logout abre no separador Turno e fica um alerta em todos os ecrãs até ao logout (não se limpa com «Limpar todos os avisos»).
> - **Retenções só nas bins de milho sujo (B01–B04) e nas bins de produto (fuba, grits)**, quando o produto está fora de especificação e só com a confirmação do supervisor de CQ (nome e PIN). Uma bin retida não se usa — não alimenta ordens, não recebe produto, não sai produto — até ser libertada pelo supervisor de CQ. Amostra rejeitada com uma ordem a encher bins: aviso para o supervisor de CQ decidir.
> - **Silos de produto:** quantidade em cada bin pedida no arranque e no fecho da ordem (0 = vazia; fica como leitura da bin); total por produto com a % de carga; a leitura diária continua em «Totais das bins».
>
> *EN:* new name FMO - Maize Mill (Portuguese name under the phone icon); a shift with a login and no logout stays open in the Shift tab with an alert until logout; QC holds only on raw maize bins B01–B04 and product bins, confirmed by the QC supervisor (name + PIN), and a held bin cannot be used until released; product-bin kg asked at job start and close, total by product with load %.

> **v2.12.0 — Preventiva — registar feita (Zhax, 14-11-2026).** Na lista de preventiva, cada tarefa tem «✓ Registar feita»: dia em que foi feita (hoje ou antes), quem fez, nota. «✓ Registar várias como feitas» deixa marcar várias tarefas (ou todas as do filtro) com o mesmo dia e nome. A tarefa deixa de estar em atraso e a próxima data conta a partir do dia em que foi feita. Uma tarefa com trabalho planeado fecha esse trabalho como feito. Tarefa sem registo de execução conta como atraso (também no relatório).
>
> *EN:* preventive list: "✓ Record done" on each task (date done, today or earlier, who did it, note) and "✓ Record several as done" (tick several tasks, or all in the filter, with one date and name); the task stops being overdue and the next date counts from the day it was done; a task with a planned job closes that job as done; no record of execution counts as overdue (also in the report).

> **v2.11.0 — Formação em FSSC (Zhax, 14-11-2026).** Novo separador **Formação** em FSSC: formações previstas (data, hora, tema, formador, para quem, n.º previsto), próximas formações, previstas ainda sem presenças (com aviso) e formações feitas com a lista de presentes e a % de presença. O resumo do mês entra no relatório de gestão (Balanced Scorecard → Aprendizagem e crescimento → Formação e competências). Os registos vão no ficheiro do dia (FSSC), como os outros.
>
> *EN:* new **Training** tab in FSSC: planned trainings (date, time, topic, trainer, audience, expected number), upcoming, planned with no attendance yet (warning), and trainings held with the attendees and attendance %; the month summary feeds the management report BSC (Learning and growth → Training and skills).

> **v2.10.0 — Release 4 (Zhax, 14-11-2026).**
> - **PIN de cada chefe de turno:** o supervisor define-o em Definições → Produção (por turma A–D). O login e o logout do turno pedem o PIN do chefe; PIN errado não grava. Chefe ainda sem PIN: grava com aviso. O PIN fica só no telemóvel (defina-o em cada um); nos registos fica só a nota de que foi mudado.
> - **Sem fórmulas no ecrã:** mergulhos, água, caudal, stock das bins, balanças e FSSC mostram só os resultados.
> - **Água adicionada (L)** no arranque da ordem, ao lado da calculada; aparece na ordem e no Excel. Vazio = não registada.
> - **Relatório por turno:** em Relatório escolha Dia inteiro, Dia 07–19 ou Noite 19–07; o Excel (CQ, produção, actividades / limpeza, segurança) fica só desse turno.
>
> *EN:* each shift leader's PIN, set by the supervisor in Settings → Production, asked at shift login and logout (wrong PIN not saved; no PIN yet = saved with a warning; the PIN stays on the phone only); no formulas on screen, results only; "Water added (L)" at job start; Report by shift (whole day, Day 07–19, Night 19–07), Excel for that shift.

> **v2.9.1 — Limpar todos os avisos (Zhax, 14-11-2026).** No separador Avisos, o botão «Limpar todos os avisos (n)» fecha todos os avisos de uma vez, com uma só explicação (função, nome, motivo e PIN), gravada como um registo. Um aviso volta se a situação mudar (ex.: mais tarefas em atraso); os do dia (login do turno, leitura da manhã, envio) voltam no dia seguinte se continuarem.
>
> *EN:* Warnings tab: "Clear all warnings (n)" closes every warning at once with one explanation (role, name, reason, PIN), saved as one record; a warning comes back if the situation changes, daily ones (shift login, morning reading, sending) come back the next day if still true.

> **v2.9.0 — Registos e relatórios (release 3; Zhax, 14-11-2026).**
> - **Turno:** trabalhos do turno escolhidos numa lista (limpeza dos pisos 0–6, reprocessamento, preparar para fumigação, arrumação do armazém, manutenção do plansifter, recolha de varreduras, outro); secção própria para os **mergulhos diários das bins B01–B04**; leituras das balanças com vírgula a cada 3 algarismos (1,234,567).
> - **Registos:** tudo o que foi registado no dia de produção, por categoria e hora (CQ, turno, ordens, grão, leituras das bins, produtos, paragens, manutenção, segurança, actividades, avisos explicados).
> - **Relatório:** além do CQ, produção por turno (balanças, extracção, % do objectivo), transferências de grão, produtos (saídas e enchimentos), paragens, segurança e actividades; o Excel do dia tem estas folhas e a lista de todos os registos.
> - **Segurança:** nova ocorrência no Diário de turno (acidente, quase-acidente, perigo, acto inseguro).
> - **Manutenção:** o separador Intervenções passa para dentro de Paragens; a lista de preventiva e os rolos aparecem em inglês com a app em inglês.
>
> *EN:* shift jobs from a list; daily B01–B04 dippings section; scale readings with commas; Records = everything on the production day by category; Report adds production, grain transfers, products, stoppages, safety and activities (also in the Excel); safety occurrences in the shift log; Interventions under Stoppages; preventive list and rolls in English.

> **v2.8.4 — Dropbox na língua escolhida (Zhax, 13-11-2026).** O cartão do Dropbox em Definições, o estado do envio diário e as mensagens de ligação passam a aparecer em português ou em inglês, conforme a língua da app.
>
> *EN:* the Dropbox card in Settings, the daily-send status and the connection messages now follow the app language.

> **v2.8.3 — Paragens da Manutenção como no separador Paragens (Zhax, 13-11-2026).** Tipo (mecânica, eléctrica, processo, outra) → código v3 → hora de início e de fim (duração calculada) → falha → acção. Módulo partilhado com a Grain-Mgt 0.12.0.
>
> *EN:* Maintenance stoppages now as in the Stoppages tab: type → v3 code → start and end (duration calculated) → fault → action; shared module with Grain-Mgt 0.12.0.

> **v2.8.2 — Conciliação das bins limpa desde já (Zhax, 13-11-2026).** A conciliação na Grain-Mgt passa a contar só desde 14/11/2026 07:00 também antes dessa hora: o histórico antigo (descargas registadas só numa das apps) deixa de aparecer como diferença.
>
> *EN:* the Grain-Mgt bin reconciliation counts only from 14/11/2026 07:00, also before that time, so the old history (discharges recorded in one app only) no longer shows as differences.

> **v2.8.1 — Bins de milho sujo com enchimento contínuo (Zhax, 13-11-2026).** B01–B04 (135 t cada) enchem e esvaziam ao mesmo tempo: a limpeza consome enquanto a Grain-Mgt descarrega. As descargas podem somar mais do que 135 t; a Grain-Mgt deixa de pedir para parar por falta de espaço ou «acima da capacidade». O nível de cada bin é o mergulho da manhã; as entradas desde o último vazio aparecem só como informação.
>
> *EN:* B01–B04 are filled continuously while cleaning draws from them; discharges may total more than 135 t and Grain-Mgt no longer asks to stop for space; the bin level is the morning dip, intake since the last empty is information only.

> **v2.8.0 — Stock dos silos e descargas da Grain-Mgt, automáticos (Zhax, 13-11-2026).**
> - O stock dos silos passa a vir sozinho da Grain-Mgt (ficheiro /Apps/Mill-App-Sync/silos-status.json, lido a cada 15 min e ao abrir). A importação da cópia à mão continua possível.
> - Desde 14/11/2026 07:00 as descargas silo → bin registam-se só na Grain-Mgt («Discharge to line») e entram aqui como transferências para B01–B04. A transferência à mão e as transferências da fila de alimentação ao iniciar a ordem deixam de existir.
> - A conciliação das bins na Grain-Mgt passa a contar só desde essa hora.
> - Definições → «Ligar leitura dos silos» (app Mill-App-Read, só leitura). Aviso na página inicial quando não está ligada ou a leitura tem mais de 2 h.
>
> *EN:* silo stock comes automatically from Grain-Mgt (silos-status.json, every 15 min); from 14/11/2026 07:00 silo → bin discharges are recorded only in Grain-Mgt and arrive here as B01–B04 transfers (manual and feed-queue transfers stop); the bin reconciliation counts only from then; Settings → "Connect silo reading" (Mill-App-Read).

> **v2.7.0 — Turno e paragens (Zhax, 12-11-2026).**
> - **Produção → Turno:** login de turno (chefe de turno, trabalhos a fazer com os objectivos do plano, estado actual, leituras iniciais das 7 balanças: Limpeza, Impurezas, B1, Fuba 1, Fuba 2, Gérmen, Farinha animal = Z.F, comentários) e logout (estado, actividades feitas, leituras finais, quantidade de cada balança no turno, % do objectivo do dia).
> - **Plano:** o objectivo vem do OEE (folha THROUGHPUT, coluna TARGET (kg)), enviado pelo pipeline em production-plan.json; o ficheiro Production Plan - 2026.xlsx deixa de ser usado.
> - **Produção → Paragens:** categoria (mecânica, eléctrica, processo, outra) → código dos Downtime Codes v3 (avarias para mecânica e eléctrica) → início e fim (duração calculada) → falha e acção.
> - **Arranque da produção:** a ordem regista a hora de arranque (até 24 h atrás).
> - **Parar linha e relatório do turno:** fecha a ordem e descarrega o relatório do turno em Excel, que passa a ter a folha «Turno — login e logout».
> - Aviso na página inicial quando o turno actual não tem login (depois da primeira meia hora).
>
> *EN:* shift login (leader, jobs and targets from the plan, state, 7 scale readings, comments) and logout (state, activities done, end readings, shift quantities, % of the day target); plan from the OEE THROUGHPUT TARGET column via production-plan.json; Stoppages tab (category → v3 code → start/finish → fault and action); job start time; "Stop line and shift report" closes the job and downloads the Excel shift report; Home warning when the current shift has no login.

> **v2.6.0 — Registos, não controlo (Zhax, 12-11-2026).** A app regista o que acontece no turno; nada segura a ordem nem a produção.
> - **Avisos em vez de bloqueios:** bin cheia, grão insuficiente, silo de outra linha, receita, humidificador — a ordem e a transferência gravam-se e o aviso fica registado.
> - **CQ:** um resultado fora do limite é só aviso (sem retenção). Fecha-se com nova amostra / correcção, ou com a explicação do Chief Miller, do supervisor de CQ ou do Production Manager, com PIN. As amostras podem entrar até 7 dias depois, com a hora da amostragem (marcadas «registada mais tarde»).
> - **Separador ⚠ Avisos** (antes Retenções) e **resumo de todos os avisos** na página inicial.
> - **Linha em produção = ordem em curso.** Saem «Arrancar / Parar linha», o estado PARADA e a escolha do produto na página inicial (corrige linha «em produção» sem ordem e produtos de ordens anteriores).
> - **Mergulho das bins B01–B04:** espaço vazio D (m) → (20 − D) × 6 750 kg; capacidade B01–B04 passa a 135 000 kg.
> - **Saídas das bins de produto** durante o dia (ensaque, granel, transferência, outro).
> - **Leitura da manhã:** acima da capacidade ou produto diferente do registado = aviso; a leitura fica gravada.
> - **Preventiva:** tarefa sem registo conta como em atraso.
> - **Envio diário:** aviso na página inicial quando o telemóvel não está ligado ao Dropbox, o envio falhou ou o dia de ontem não foi enviado.
>
> *EN:* records, not control. Nothing blocks a job: operational problems are recorded warnings; QC out-of-limit results are warnings (no hold) closed by a correction or an explanation (Chief Miller / QC supervisor / Production Manager, PIN); samples accepted up to 7 days late. Warnings tab and Home summary. A line runs when a job runs (Start/Stop line removed). B01–B04 dips (20 − D) × 6 750 kg, capacity 135 t. Product bin dispatch. Preventive tasks with no record are overdue. Upload warning.

> **v2.5.0 — Códigos de paragem v3 (Downtime Codes v3).** Lista de 60 códigos segundo as decisões de 5, 6 e 9 de novembro de 2026.
> - P25 (ROLL DAMAGE IN PRODUCTION) removido; os registos antigos mantêm o código guardado.
> - P24 = Processo. P16 e P19 = Outra (decisão de 9 de novembro, altera D-17). O04 = Outra («POWER FAILURE»). O11 = Outra («FEED MILL», excluída, externa). P06 = «ROLLER CHANGE».
> - P17 mantém «FUBA BIN FULL» até o ficheiro Downtime Codes v3 ser atualizado.
>
> *EN:* Downtime Codes v3, 60 codes per the 5, 6 and 9 Nov 2026 owner decisions. P25 removed (old records keep their stored code); P24 Process; P16, P19 (9 Nov), O04 and O11 Other; P06 "ROLLER CHANGE"; P17 name kept until the v3 workbook is updated.
>
> **v2.4.0 — Totais das bins de manhã (30-10-2026).** Em Produção → Bins, regista-se todas as manhãs o total de cada bin: milho sujo, temperado e produto acabado.
> - Durante o dia, o nível de cada bin acompanha as transferências e as ordens.
> - Uma bin cheia bloqueia a ordem. A ordem mostra as próximas bins da fila com espaço, que se juntam com um toque; quando uma enche, passa à seguinte.
> - Há aviso na página inicial enquanto a leitura do dia não estiver feita.
>
> *EN:* morning bin totals. Each bin's level follows transfers and jobs during the day; a full bin blocks the job, and the next bins in the queue are offered.

> **v2.4.0 (28-10-2026) — Manutenção.** Novo separador 🔧 com:
>
> - **Turno:** técnicos de serviço e notas de passagem.
> - **Paragens:** categoria Processo / Avaria / Outra, código FMO e duração. Separadas do diário de turno; não entram nos 72 min/dia.
> - **Intervenções:** o que foi feito, material, quem fez, início e fim.
> - **Preventiva:** trabalhos por semana, com progresso, adiamento e aviso de atraso.
>   - Lista de preventiva da Linha C: 62 tarefas, mensais e trimestrais.
>   - Ao planear a semana escolhe-se da lista. Só aparecem as tarefas devidas; depois de feita, a tarefa fica bloqueada até voltar a vencer.
>   - As tarefas em atraso dão aviso.
> - **Rolos:** os 58 pares das tabelas de estriagem dos moinhos C e D. As horas de marcha contam desde a última troca, ou desde 01-08-2026, a partir da coluna «Hours Run» do OEE (ficheiro roll-hours.json enviado pelo pipeline).
>   - Horas ideais: B1/B2 1200 h, B3/B4 2400 h, G1/G2 1800 h, G3 2400 h, R 3000 h. Alteram-se em Definições → Definições dos rolos, com PIN.
>   - Inspecção semanal só depois das horas ideais: ainda bom, para reestriar ou estado crítico.
>   - Escovas: aviso quando estão em estado crítico ou em falta.
>   - Também se registam o diâmetro de cada rolo, os IDs dos rolos e o registo de reestriagem.
> - **Notas:** observações, requisitos e outra informação.
>
> **Novo separador FSSC (conformidade FSSC 22000 v7, categoria CIV).**
> - **Avaliação mensal:** 78 requisitos (ISO 22000, PRP e requisitos adicionais §2.5), classificados como na auditoria: conforme, NC menor, NC maior, NC crítica ou N/A. Uma NC maior limita a pontuação a 89 %; uma NC crítica limita-a a 49 %.
> - **Fecho do mês:** pelo supervisor de CQ com PIN, até ao dia 10 do mês seguinte.
> - **Registo de documentos:** versões, aprovação e revisões em atraso.
> - **Acções correctivas:** com prazo.
> - **Relatório:** a pontuação entra no relatório de Gestão.
> - **Reclamações de clientes:** ID automático, lote, motivo, correcção, acção adicional e prevenção da repetição. Fecha-se só com prevenção e verificação da eficácia. Há aviso quando a reclamação afecta a segurança alimentar ou passa do prazo.
> - **Consumíveis por turno:** entram nos relatórios da Equipa e de Gestão.
>
> Os registos nunca se alteram; corrige-se com «Anular». Os registos vão no ficheiro diário (schema 3).
>
> *EN:* a new **Maintenance** tab: shift, stoppages, interventions, preventive jobs, consumables per shift, and notes. **Rolls:** 58 roll pairs from the fluting tables. Run hours come from the OEE "Hours Run" and are counted since the last change (or 01-08-2026). Ideal hours can be changed in Settings with the PIN. A weekly inspection is asked for once a pair passes its hours. Brushes are inspected too. Diameters and roll IDs are recorded. Warnings show in the app and in the daily reports. **New FSSC tab** (FSSC 22000 v7, category CIV):
> - Monthly check of 78 requirements with audit grading (a Major caps the score at 89 %, a Critical at 49 %).
> - The month is closed by the QC supervisor with the PIN.
> - Also: a document register, and corrective actions with due dates.
> - The score is shown in the Management report.
> - Customer complaints: ID, lot, reason, remedy, further action and prevention. A complaint is closed only with a prevention action and a verification.

> **v2.3.3 (26-10-2026) — P18 conforme v3; gordura da Fuba 2 só com limite superior.** O código P18 (plano de inspecção/limpeza) passa a "Excluded - Planned", como no FMO Downtime Codes v3; a lista guardada no dispositivo é actualizada ao abrir (nomes PT mantêm-se). O nome do P17 não muda (decisão em aberto). Limites por defeito da gordura (só superior, sem aviso inferior; Zhax 26-10-2026): Super Fuba < 1,5 %, Fuba 1 < 2,5 %, Fuba 2 < 4,0 % — **nos dispositivos já configurados, alterar em Definições → Limites** (a app não muda limites guardados sem autorização). / P18 becomes "Excluded - Planned" (v3); the device code list updates on opening. Fat defaults (upper only): Super < 1.5 %, Fuba 1 < 2.5 %, Fuba 2 < 4.0 % — on devices already set up, change them in Settings → Limits.

> **v2.3.2 (26-10-2026) — fecho do dia no Dropbox.** Depois das 07:00, o dia de produção que terminou é enviado mais uma vez (mesmo sem alterações; vazio se não houver registos), ao abrir ou voltar à app, a cada 15 min com a app aberta, ou depois de uma gravação. Assim o pipeline sabe que o dia está fechado. Basta abrir a Prodn-Mgt de manhã com o Dropbox ligado. / After 07:00 the production day that ended is uploaded once more (empty if it has no records), on opening or returning to the app, every 15 min while open, or after a save, so the pipeline can mark the day complete. Opening Prodn-Mgt in the morning with Dropbox linked is enough.

> **v2.3.1 (24-10-2026) — novo nome: Prodn-Mgt** (antes Mill-QC). Novo endereço: https://ray2112.github.io/Prodn-Mgt/ — reinstale a app a partir deste endereço; os registos e a ligação ao Dropbox mantêm-se. A pasta do Dropbox continua `/Apps/Mill-CD/` e os ficheiros diários mantêm o nome `AAAA-MM-DD_FMO_MillQC.json`. New name **Prodn-Mgt** (formerly Mill-QC); reinstall from the new address; records and the Dropbox link are kept; Dropbox folder and file names unchanged.

> **v2.3.0 (24-10-2026) — importar resultados do WhatsApp.** Amostra → "Colar do WhatsApp": cole as mensagens do grupo do CQ, escolha a linha e o dia de produção e carregue em "Analisar". A pré-visualização mostra cada amostra com a decisão (aceite / aviso / rejeitado) pelos limites da app; só depois de "Importar" é que é gravada, como uma amostra manual (mesmas retenções e alertas), com a origem, o equipamento e o texto original da mensagem. Formato reconhecido: hora ("9h"), "Milho Seco-", "Milho Húmido-16.8%", nome do produto ("Fuba Amarela" = Fuba 2), "Humidade / Proteínas / Cinzas / Gorduras / Fibras -valor%", "Equipamento em uso: …"; aceita o cabeçalho "[09:39, 24/10/2026] Nome:". Valor vazio = não medido; linha ou produto não reconhecido = assinalado, nunca adivinhado. A humidade do milho (seco e húmido) vai para a ordem em curso na linha à hora da mensagem; sem ordem, não é gravada. Colar a mesma mensagem duas vezes não duplica.

> **v2.2.0 (23-10-2026) — leituras de balança por turno.** Produção → Diário de turno → "Leituras de balança": no início e no fim de cada turno, leia o totalizador da balança de fluxo **B1** (grão moído) de cada linha e o totalizador de cada produto. A app mostra a quantidade do turno (fim − início) e a extracção de cada produto (produto ÷ grão B1). As leituras ficam ligadas ao turno escolhido no diário, não à hora da gravação (o fim do turno de dia lido às 19:05 conta para o turno de dia). Uma leitura repetida é recusada; para corrigir, use "Corrigir" e indique o motivo (a leitura original fica gravada). Falta de leitura ou fim menor que o início aparece assinalado e não dá valor. As leituras seguem nos ficheiros diários para o Dropbox (formato 2). Base de dados v5 (nova loja `shiftReadings`; os dados existentes mantêm-se).

> **v2.1.0 (23-10-2026) — registos diários para o Dropbox (FMIP).** Com o Dropbox ligado, depois de cada gravação (espera de 5 s) a app envia um ficheiro por dia de produção (07:00–07:00) para `/Apps/Mill-CD/records/AAAA-MM-DD_FMO_MillQC.json`, com todos os registos desse dia (amostras, retenções, alertas, alterações de limites, relatórios, ordens, eventos das bins, diário de turno, snapshots, alterações de produção, transferências de grão) e um manifesto (contagens por loja, incluindo zeros, e por turno). Os registos em modo de teste vão para `/records-test/`. Só são enviados os dias que mudaram; um envio falhado fica pendente e é repetido na gravação seguinte, ao abrir a app ou com "Enviar agora" (Definições). O estado do último envio e as falhas aparecem em Definições. O PIN e a configuração local nunca são enviados.

> **v2.0.0 (23-10-2026) — ligação ao Dropbox para a Grain-Mgt.** Definições → "Ligar ao Dropbox" (uma vez por dispositivo). Depois de cada gravação, a app envia o `bins-status.json` (saldo e transferências de cada silo de milho sujo desde o último vazio) para `/Apps/Mill-CD/`. A Grain-Mgt lê este ficheiro para verificar as descargas e conciliar silo a silo (tolerância 0 kg). Sem ligação, nada é enviado e a cópia local continua a ser guardada. A chave secreta da app Dropbox não está no código.
> - Correcção: a lista de silos de milho sujo na transferência mostrava a capacidade 1000 vezes maior.

> **v1.7.0 (15-10-2026) — união das alterações de 1.5.0 e contrato v1 com a v1.6.0.** Quantidades em kg (migração única de t para kg), 61 códigos de paragem do ficheiro `2026-09-30_FMO_Downtime_Codes_v2.xlsx` com Tier 3 e tratamento OEE, registos com `uid`, `deviceId`, `createdAt` e turno. A turma passa a ser **derivada da data e hora** pela rotação de 8 turnos (ancora 14-10-2026 07:00 = C; ciclo C B A C D A B D), já não é escolhida no ecrã.

> **v1.6.0 (13-10-2026) — operadores dos limites editáveis.** No editor de limites (Definições → Limites, PIN) o supervisor escolhe agora **≤ ou <** no máximo e **≥ ou >** no mínimo; a alteração fica registada. Permite, por exemplo, “3,00 % máx.” (3,00 passa) em vez de “< 3,0”.
> - **Especificações internas Carrinho (confidenciais) não estão no código** — este repositório é público. Os limites de especificações internas introduzem-se em cada telemóvel no editor de limites, com PIN; ficam no telemóvel e nas cópias de segurança.

> **v1.5.0 (09-10-2026) — vários produtos na mesma ordem.**
> - Uma ordem pode fazer **vários produtos ao mesmo tempo** (ex.: Fuba 2 + grits cervejeira), sem limite fixo. Cada produto tem a sua **extracção alvo** e os seus **silos de destino**; a soma das extracções não pode passar 100 %. Um silo só pode ser de um produto na ordem; capacidade verificada por produto.
> - **CQ:** cada produto em curso tem os seus controlos horários e por turno, e os seus atrasos. A linha mostra “Produtos em curso (ordem de produção)”.
> - **Retenções:** continuam a ser da linha, mas só fecham quando **cada produto rejeitado** tem uma re-amostra aceite/aviso depois da acção correctiva. Uma amostra boa de outro produto não liberta a linha.
> - Ordens iniciadas na v1.4.0 (um produto) continuam a aparecer e a fechar normalmente.

> **v1.4.0 (09-10-2026) — receita e extracção por ordem; códigos de paragem v2.**
> - **Não há receita fixa.** Em cada ordem o chefe de turno indica a **receita da ordem** (cor(es) e grau(s) de milho, conforme instrução do Chefe Moleiro) e a **extracção alvo (%)**. Ambas obrigatórias; o produto esperado = grão × extracção alvo.
> - Silo de milho sujo com cor ou grau **fora da receita da ordem**: aviso e registo na ordem (“Fora da receita da ordem”), **não bloqueia** e não pede autorização. Outro cereal ou silo sem designação **continua a bloquear**.
> - Definições → Produção já não tem extracção nem receitas por produto (valores antigos ficam guardados, sem uso).
> - Códigos de paragem **v2**: nomes EN corrigidos e nomes PT revistos (pré-AO90). Telemóveis com a lista antiga **nunca editada** passam automaticamente para a v2 ao abrir (registado nas alterações, "app 1.4.0"). Listas já editadas no telemóvel não são alteradas.
> - Excel do turno: novas colunas “Receita da ordem” e “Fora da receita”.
> - **Molhador por linha:** máximo C 2 500 L/h, D 1 500 L/h (Zhax, 09-10-2026), editável em Definições → Produção (PIN). A ordem bloqueia acima do máximo da linha; a humidade por turno usa o máximo actual da linha, também em ordens iniciadas antes da v1.4.0.
> - As descrições das secções abaixo referentes a receitas por produto e autorização de mistura aplicam-se só até à v1.3.0.

**PT** · [EN abaixo](#english)

App offline (PWA) para o auto-controlo de qualidade nas linhas de moagem. Separada da app de Silos (`Grain-Mgt`): repositório, endereço, base de dados (`moagem-cq`) e cache próprios.

Endereço (depois de publicada): https://ray2112.github.io/Prodn-Mgt/

## O que faz
- **Tipo de moagem:** Milho (configurado) · Trigo e Arroz (ainda sem produtos/limites).
- **Turma A/B/C/D** deduzida da data e hora pela rotação de 8 turnos (ancora 14-10-2026 07:00 = C); não se escolhe. Turno **Dia 07–19 / Noite 19–07** automático pela hora.
- **Linhas:** Moinho C e Moinho D (nomes editáveis com PIN). Para cada linha: produto em produção, arrancar/parar, controlos previstos e em atraso.
- **Decisão automática por amostra:** Aceite · Aviso · Rejeitado (o pior parâmetro manda). Rejeitado → **linha RETIDA**.
- **Retenção:** fecha só com PIN de supervisor + acção correctiva **e** uma re-amostra posterior Aceite/Aviso. Re-amostra rejeitada volta a pedir acção.
- **Alertas:** alarme no ecrã, som, vibração, notificação (com a app aberta) e botão **Enviar por WhatsApp** com o texto preenchido.
- **Relatório diário 07:00–07:00:** Excel com folhas Resumo, Amostras, Alertas, Retenções, Limites em vigor, Alterações de limites. A partir das 07:00, ao abrir a app aparece "Relatório do dia … pronto".
- **Correcções:** os registos nunca são editados; a correcção é um novo registo com motivo e o original fica "SUBSTITUÍDA".
- **Limites editáveis** só com PIN, supervisor e motivo; cada alteração fica registada (valor anterior/novo).

## Produção (novo em v1.1.0) — separador ▶ Produção
- **Ordens de produção:** produto, linha, grão a moer (kg), silos de grão por ordem de descarga, silos de produto de destino, humidade inicial, impurezas, humidade alvo do grão temperado, caudal de grão (vazio = capacidade ÷ 24 h).
- **Cálculos:** água = grão sujo × (alvo − inicial) ÷ (100 − alvo), total (L) e caudal (L/h); duração; produto esperado = grão × extracção alvo (só se definida).
- **A ordem é bloqueada se:** a receita do produto (cores e graus de milho permitidos) não está definida ou o silo não cumpre; o grão disponível não chega (seleccione mais silos — esvazia o 1.º, depois o seguinte); um silo de grão tem evento de armazenagem Vermelho/Emergência aberto; um silo de produto já contém outro produto ou não é alimentado pela linha; a água necessária excede o molhador (2 500 L/h); a linha já tem ordem em curso; falta o stock de silos.
- **Stock de grão:** importado da cópia de segurança da app de Silos (`Grain-Mgt`). Ordens criadas depois da exportação descontam o grão (ordens fechadas pela quantidade real). O chefe de turno confirma que nenhum silo está retido na app de Silos.
- **Integração com o CQ:** iniciar uma ordem põe a linha em produção no CQ com esse produto; os alertas e retenções do CQ aparecem na ordem. Fechar a ordem pára a linha no CQ.
- **Silos de produto:** estado (vazio / produto) a partir das ordens; "Marcar vazio" com nome; "Definir conteúdo" (estado inicial) com PIN.
- **Diário de turno:** ocorrências (categoria, linha, equipamento, paragem em min, acção; abertas até serem fechadas com resolução) e actividades (limpeza e arrumação por piso, reprocessamento em kg, limpeza de equipamento, manutenção, outra). Nada é editado: anula-se com motivo. Excel por turno (Ordens, Ocorrências, Actividades, Alertas, Silos de produto) e resumo por WhatsApp.
- **Definições → Produção (PIN, supervisor, motivo, registado):** capacidade das linhas (C 500 000 kg/dia, D 300 000 kg/dia), molhador máx. 2 500 L/h, extracção alvo e receita por produto (**vazias por defeito**), lista de silos de produto, pisos.
- **Dados mestre — IDs canónicos (v1.3.0, Zhax 09-10-2026):** silos de grão **S01–S21** (app de Silos); silos de milho sujo **B01–B04** (linhas C e D, 130 t); milho temperado **B05–B06** (linha C, 95 t) e **B07–B08** (linha D, 55 t); silos de fuba e grits **B34, B35** (C/D, 60 t), **B40, B44, B45, B46** (C, 188 t), **B43** (D, 188 t), **B47** (C, 145 t). Editáveis em Definições → Produção (PIN, registado); o mesmo ID não pode estar em duas listas.
- **Chefes de turno (v1.3.0):** um por turma (A–D), introduzidos em Definições → Produção (PIN, registado). Ficam só no telemóvel e nas cópias de segurança — não estão no código, que é público. Com a lista preenchida, "Chefe de turno" é escolhido da lista (por defeito o chefe da turma seleccionada) e o registo guarda nome e turma.
- **Separador Grão (v1.3.0):** importar o stock da app de Silos; **transferência** silo(s) de grão → silo de milho sujo (esvazia o 1.º silo, depois o seguinte). Bloqueia: ID fora da lista S01–S21 (renomear na app de Silos), outro cereal, silo sem designação, evento de armazenagem Vermelho, stock insuficiente, silo de milho sujo cheio. Aviso se o silo de moagem ficar com mistura de cores/graus. "Marcar vazio" com nome e PIN (o saldo no registo fica gravado).
- **Ordens a partir dos silos de milho sujo (v1.3.0):** a ordem tira grão de B01–B04 (sequência ou mistura em %) e indica o silo de milho temperado da linha. A receita é verificada contra o conteúdo de cada silo de moagem (cores/graus dos silos de grão que o encheram); fora da receita só com autorização de supervisor. A ordem guarda o conteúdo de cada silo no arranque (rastreabilidade).
- **Silos de produto:** a ordem é bloqueada se o produto esperado não couber nos silos de produto vazios escolhidos; silo já com o mesmo produto = nível desconhecido (aviso).
- **Mistura (v1.2.0):** modo Sequência (silo a silo) ou Mistura (% por silo, soma 100, humidade e impurezas por silo → média ponderada). Silos de outra cor/grau fora da receita só com autorização de supervisor (nome, motivo, PIN), registada na ordem. Outro cereal nunca. Mudar os silos anula a confirmação e a autorização.
- **Humidade do milho por turno (v1.2.0):** em cada ordem em curso, cada turno regista a humidade do milho; a app recalcula o caudal de água para o alvo e avisa se exceder o molhador. Aviso no Início e na ordem enquanto faltar a leitura do turno. Folha própria no Excel do turno.
- **Códigos de paragem FMO (versão 2):** as ocorrências usam os 61 códigos de `2026-09-30_FMO_Downtime_Codes_v2.xlsx` (folha Folha1), agrupados P/A/O. Com paragem (min > 0) o código é obrigatório. **V2 é a categoria de referência**; a paragem do turno é somada por V2 e por tratamento OEE. Cada registo guarda uma cópia do código como estava (nome EN/PT, V1, V2, Tier 3, OEE). A coluna "Decisão" foi retirada.
- **Editor de códigos (Definições → Códigos de paragem):** nome PT (tradução), Tier 3, tratamento OEE, activo/inactivo e novos códigos, com supervisor, motivo e PIN; cada alteração fica registada. Códigos não se apagam (desactivam-se). **Tratamento OEE vem vazio**; a lista de opções (paragem planeada / perda de disponibilidade / perda de desempenho) é proposta da app, não do ficheiro FMO. P17 e P24 não têm V2 no ficheiro.
- **Identificadores:** registos de produção com UUID (`crypto.randomUUID`) + `deviceId`.
- **Formato preparado para sincronização:** registos de produção com `uid` único (identificador do dispositivo + hora), turma, turno e dia de produção. Cópia de segurança formato 2 (inclui produção); o identificador do dispositivo e o PIN nunca são exportados.

## Novidades na v1.5.0

- **Códigos de paragem** pelo ficheiro `2026-09-30_FMO_Downtime_Codes_v2.xlsx` (folha Folha1): 61 códigos (inclui P25), categoria **Tier 3** e **tratamento OEE** de cada código (Counted as loss / Excluded - Planned / Excluded - External). Colunas V1, V2 e Decisão retiradas. P17 renomeado FUBA BIN FULL (decisão de Zhax). Os nomes PT e a activação já definidos mantêm-se; a migração avisa os códigos que deixam de existir.
- **Unidades em kg**: capacidades de linha (kg/dia), de silos de produto e de silos de milho sujo/temperado (kg); caudal de grão em kg/h. Trabalhos anteriores (feedTph em t/h) continuam válidos e são lidos ×1000. A configuração guardada é convertida uma vez (`unitsVersion`).
- **Turnos**: D = 07:00–19:00, N = 19:00–07:00 (dia de produção = data em que começa o turno). Cada registo guarda o turno, a turma (A–D) e o operador.
- Registos de amostras, alertas e retenções passam a guardar o turno, quando têm hora.

Nota: os registos criados antes de v1.5.0 guardam o código de paragem como estava (OEE "não definido"); não foram reclassificados.

## Novidades na v1.4.0
- **Chaves UUID nos registos de CQ:** amostras, retenções, alertas, alterações de limites e relatórios passam a ter identificador UUID. A migração corre sozinha na primeira abertura e reescreve as ligações (correcções, retenções, alertas). Cópias de formato 3 e anteriores são migradas ao importar.
- **Código curto:** as amostras mostram 8 caracteres do identificador (ex.: `#3f9a1c2e`) em vez de um número. A exportação para Excel usa o mesmo código curto; o identificador completo fica na cópia de segurança.
- **Mestre partilhado de limites:** Definições → Limites partilhados. Exporta um ficheiro com os limites do tipo de moagem e a versão (instante da última alteração). Cada telemóvel importa o ficheiro com o PIN de supervisor. Só uma versão mais nova é aplicada; as alterações ficam registadas. Cada amostra nova guarda a versão dos limites em vigor. **Confidencial:** o ficheiro com os limites não vai para o repositório.
- Correcção: a importação do mestre pode ser repetida com o mesmo ficheiro após um PIN errado.

## Produtos e limites iniciais
Fonte: *Maize Product Quality Matrix — FMO / Carrinho v1.0 (06-10-2026)*, valores **SA R.63 (2016)** adoptados provisoriamente. 13,5 % de humidade é alvo **FMO proposto**; 13 % para ração é referência de indústria de rações.

| Produto | Gordura % | Fibra % | Granulometria | Humidade % |
|---|---|---|---|---|
| Super Fuba | < 2,0 | ≤ 0,8 | ≥ 90 % passa 1,40 mm; < 90 % passa 0,30 mm | ≤ 13,5 OK · > 13,5–14,0 aviso · > 14,0 rejeita |
| Fuba 1 | 2,0 – < 3,0 | ≤ 1,2 | ≥ 90 % passa 1,40 mm | idem |
| Fuba 2 | 3,0 – < 4,0 | ≤ 1,2 | ≥ 90 % passa 1,40 mm | idem |
| Integral | ≥ 3,7 | 1,8 – 2,5 | ≥ 90 % passa 2,36 mm | idem |
| Ração Animal | só registo | só registo | — | ≤ 13,0 (acima rejeita) |
| Grits Cervejeira | ≤ 1,5 | ≤ 0,8 | ≥ 90 % passa 4,0 mm; ≤ 5 % passa 0,50 mm | idem humano |
| Grits Snack | ≤ 1,5 | ≤ 0,8 | ≥ 90 % passa 2,0 mm; ≤ 5 % passa 0,850 mm | idem humano |
| Arroz de Milho | ≤ 1,5 | ≤ 0,8 | ≥ 90 % passa 4,0 mm; ≤ 5 % passa 1,18 mm | idem humano |

**Regras escolhidas:** gordura/fibra **abaixo** do mínimo da classe = Aviso (não retém). Sem banda de aviso para gordura, fibra e granulometria até o supervisor a definir. Qualquer defeito físico (odor, cor, bolor, insectos, matéria estranha) = Rejeitado.

**Frequências:** horária — humidade, gordura, físico, e granulometria dos grits. Por turno (= 1 lote, definição da app) — fibra e granulometria das fubas. Proteína, cinzas, amido, brancura, pintas, aflatoxinas, fumonisinas — quando aplicável, só registo (a matriz não define limites). Tolerância antes de "em atraso": 10 min (definição da app, editável).

## Limitações
- Dados só no telemóvel — exportar cópia de segurança regularmente.
- Sem servidor: não envia SMS; as notificações só funcionam com a app aberta. O relatório das 07:00 é gerado ao abrir a app.
- O PIN é um dissuasor, não segurança forte, e não pode ser recuperado.
- Não testado ainda em iPhone/Safari.
- Produção: o estado de retenção dos silos de grão só é lido parcialmente da cópia da app de Silos (eventos abertos); a confirmação do chefe de turno é obrigatória. Capacidade dos silos de produto não é verificada (não definida). Base de conhecimento e recomendações a partir dos resultados do laboratório: versão 2.

## Técnico
JS simples, sem compilação. `js/logic.js` regras puras (testes: `node tests/logic.test.js`, `node tests/prod.test.js`; chaves de texto: `node tests/keys.check.js`). `js/db.js` IndexedDB. `js/i18n.js` PT/EN. `sw.js` cache `moagem-cq-v…` (mudar em cada versão). SheetJS CE 0.18.5 (Apache-2.0) em `vendor/`.

---

<a id="english"></a>
## English

Offline PWA for in-process quality control (auto-control) on the mill lines. Separate from the Silos app (`Grain-Mgt`): its own repo, address, database (`moagem-cq`) and cache.

> **v2.3.0 (24-10-2026) — import results from WhatsApp.** Sample → "Colar do WhatsApp": paste the QC group messages, choose the line and production day, and press "Analisar". The preview shows each sample with its decision (accept / warning / reject) against the app's limits; nothing is saved until "Importar", and then each sample is saved as a manual sample (same holds and alerts), with its source, instrument and the original message text. Recognised format: hour ("9h"), "Milho Seco-", "Milho Húmido-16.8%", product name ("Fuba Amarela" = Fuba 2), "Humidade / Proteínas / Cinzas / Gorduras / Fibras -value%", "Equipamento em uso: …"; the "[09:39, 24/10/2026] Name:" header is accepted. An empty value is not measured; an unknown line or product is flagged, never guessed. Maize moisture (dry and tempered) goes to the job running on the line at the message hour; with no job it is not saved. Pasting the same message twice does not duplicate.

> **v2.2.0 (23-10-2026) — shift scale readings.** Production → Shift log → "Scale readings": at the start and end of each shift, read the **B1** flow-scale totaliser (grain milled) of each line and the totaliser of each product. The app shows the shift quantity (end − start) and the extraction of each product (product ÷ B1 grain). Readings belong to the shift chosen in the log, not to the time of saving (the day-shift end read at 19:05 counts for the day shift). A repeated reading is refused; to fix one, use "Correct" with a reason (the original is kept). A missing reading, or an end below the start, is flagged and gives no value. Readings go to Dropbox in the daily files (format 2). Database v5 (new `shiftReadings` store; existing data kept).

> **v2.1.0 (23-10-2026) — daily records to Dropbox (FMIP).** With Dropbox linked, after each save (5 s wait) the app uploads one file per production day (07:00–07:00) to `/Apps/Mill-CD/records/AAAA-MM-DD_FMO_MillQC.json`, holding every record of that day (samples, holds, alerts, limit changes, reports, jobs, bin events, shift log, snapshots, production changes, grain moves) and a manifest (counts per store, zeros included, and per shift). Test-mode records go to `/records-test/`. Only changed days are uploaded; a failed upload stays pending and retries on the next save, on opening the app, or with "Enviar agora" (Settings). Settings shows the last upload and any failure. The PIN and local configuration are never uploaded.

> **v2.0.0 (23-10-2026) — Dropbox link for Grain-Mgt.** Settings → "Ligar ao Dropbox" (once per device). After each save, the app sends `bins-status.json` (balance and transfers of each dirty maize bin since it was last emptied) to `/Apps/Mill-CD/`. Grain-Mgt reads this file to check discharges and reconcile silo by silo (0 kg tolerance). Without the link nothing is sent and the local copy is still kept. The Dropbox app secret is not in the code.
> - Fix: the dirty maize bin list in the transfer form showed the capacity 1000 times too large.

- **Mill type:** Maize (configured) · Wheat and Rice (no products/limits yet).
- **Crew A/B/C/D** derived from date and time by the 8-slot rotation (anchor 2026-10-14 07:00 = C); not chosen. **Day 07–19 / Night 19–07** set from the clock.
- **Lines:** Mill C and Mill D (renamable with PIN): running product, start/stop, due and overdue checks.
- **Per-sample decision:** Accept · Warning · Reject (worst parameter wins). Reject → **line ON HOLD**.
- **Hold release:** supervisor PIN + corrective action **and** a later re-sample that is Accept/Warning. A rejected re-sample asks for a new action.
- **Alerts:** on-screen alarm, sound, vibration, notification (app open) and **Send via WhatsApp** with pre-filled text.
- **Daily report 07:00–07:00:** Excel with Summary, Samples, Alerts, Holds, Limits in force, Limit changes. After 07:00 the app shows "Report for … is ready".
- **Corrections:** records are never edited; a correction is a new record with a reason, the original shows as SUPERSEDED.
- **Limits** editable only with PIN, supervisor name and reason; every change is logged.

Products and limits: see the table above (source: FMO Maize Quality Matrix v1.0, SA R.63 values adopted for now). Rules chosen: fat/fibre **below** class minimum = Warning; no warning band for fat/fibre/granulation until set; any physical defect = Reject. Frequencies: hourly — moisture, fat, physical, grits granulation; per shift (= one lot, app definition) — fibre and meal granulation; other tests record-only.

> **v1.6.0 (13-10-2026) — editable limit operators.** In the limits editor (PIN) the supervisor now chooses ≤ or < for the maximum and ≥ or > for the minimum; changes are logged. Confidential internal Carrinho specifications are not in the code (public repository): they are entered per phone in the limits editor and stay on the phone and in backups.

> **v1.5.0 (09-10-2026) — several products per job.** A job can make several products at once (e.g. Fuba 2 + brewing grits), no fixed limit; each product has its own target extraction and destination bins, extractions may not exceed 100 % in total, a bin belongs to one product, capacity is checked per product. QC tracks hourly/shift checks and overdue status for each running product. Holds stay per line but close only when every rejected product has a passing re-sample after corrective action; a good sample of another product does not release the line. v1.4.0 single-product jobs still display and close normally.

> **v1.4.0 (09-10-2026) — per-job recipe and target extraction; downtime codes v2.** No fixed recipe: at each job the shift leader enters the job recipe (maize colour(s) and grade(s), as instructed by the Chief Miller) and target extraction (%), both required. Dirty-bin content outside the job recipe is recorded as a warning on the job and does not block or need authorisation; other cereal or an undesignated silo still blocks. Production settings no longer hold extraction or recipes per product. Downtime codes v2 (corrected EN names, revised pre-AO90 PT names); phones whose old list was never edited upgrade automatically on opening (logged), edited lists are left unchanged. Shift Excel gains "Job recipe" and "Off recipe" columns. Dampener limit per line: C 2,500 L/h, D 1,500 L/h (editable with PIN); jobs block above the line limit and shift moisture readings use the current line limit, including jobs started before v1.4.0. Earlier notes about per-product recipes and blend authorisation apply up to v1.3.0 only.

**Production (new in v1.1.0, ▶ Production tab):** jobs with product, line, grain kg, grain silos in discharge order, destination bins, initial moisture, impurities, target tempered-grain moisture and grain feed rate (blank = capacity ÷ 24 h). Calculates water on dirty grain (total L and L/h), duration, and expected product from target extraction (only when set). A job is **blocked** when the product recipe (allowed maize colours/grades) is not set or a silo does not match, grain is short (select more silos), a grain silo has an open Red/Emergency storage event, a bin holds another product or is not fed by the line, the water rate exceeds the 2,500 L/h dampener, the line already has a running job, or no silo stock is imported. Grain stock comes from the Silos app backup; later jobs deduct grain. Starting a job sets the QC line running with that product, QC alerts/holds show on the job, closing it stops the QC line. Shift log: issues (downtime, action, open/closed) and activities (housekeeping by floor, reprocessing kg, cleaning, maintenance); entries are voided with a reason, never edited; Excel per shift and WhatsApp summary. Production settings (PIN, logged): line capacity, dampener max, target extraction and recipe per product (**blank by default**), bin list, floors. Canonical IDs (v1.3.0): grain silos S01–S21; dirty maize bins B01–B04 (C and D, 130 t); tempered B05–B06 (C, 95 t), B07–B08 (D, 55 t); fuba/grits bins B34, B35 (C/D, 60 t), B40, B44, B45, B46 (C, 188 t), B43 (D, 188 t), B47 (C, 145 t). Shift leaders per crew (A–D) are entered on the phone in Settings → Production (PIN, logged) and kept out of the public code; once set, "Shift leader" is a pick-list defaulting to the selected crew's leader. Grain tab: transfers from grain silos into dirty bins (refused for IDs outside S01–S21, other cereal, Red storage event, short stock, full bin). Jobs draw from dirty bins and name the line's tempered bin; recipe checked against bin contents; product-bin capacity checked against expected product. Blend mode (% per silo, weighted moisture/impurities); off-recipe colour/grade only with supervisor authorisation. Each shift records maize moisture on running jobs and the water rate is recalculated. Issues use the 60 FMO downtime codes (v2) from Downtime_Codes.xlsx, required when there is downtime; V2 is the reference category and downtime is summed by V2 and OEE treatment. Codes are editable with supervisor, reason and PIN (PT name, V2, Tier 3, OEE treatment, active, new codes); every change is logged. OEE treatment starts blank and its option list is the app's proposal, not from the FMO file. 'Decisão' removed. Records carry a unique `uid` for future sync; backup format 2.

Limitations: data on the phone only (export backups); no SMS, notifications only while open; report generated on opening after 07:00; PIN is a deterrent and cannot be recovered; not yet tested on iPhone/Safari; grain-silo hold status is only partly read from the Silos backup (open events), so the shift leader must confirm; bin capacity not checked; knowledge bank and lab-result recommendations come in version 2.

## New in v1.5.0

- **Downtime codes** from `2026-09-30_FMO_Downtime_Codes_v2.xlsx` (sheet Folha1): 61 codes (includes P25), **Tier 3** category and **OEE treatment** per code (Counted as loss / Excluded - Planned / Excluded - External). V1, V2 and Decision columns removed. P17 renamed FUBA BIN FULL (decision by Zhax). Existing PT names and active flags are kept; the migration reports codes that no longer exist.
- **Quantities in kg**: line capacities (kg/day), product silos and dirty/tempered bins (kg); grain feed rate in kg/h. Older jobs (feedTph in t/h) remain valid and are read ×1000. Stored configuration is converted once (`unitsVersion`).
- **Shifts**: D = 07:00–19:00, N = 19:00–07:00 (production day = the date the shift starts). Each record stores shift, crew (A–D) and operator.
- Samples, alerts and holds store the shift when they have a time.

Note: records created before v1.5.0 keep the downtime code as it was (OEE "not set"); they were not reclassified.

## New in v1.4.0
- **UUID keys on QC records:** samples, holds, alerts, limit changes and reports now have UUID identifiers. The migration runs on first open and rewrites the links (corrections, holds, alerts). Backups of format 3 and older are migrated on import.
- **Short code:** samples show 8 characters of the identifier (e.g. `#3f9a1c2e`) instead of a number. The Excel export uses the same short code; the full identifier stays in the backup.
- **Shared limits master:** Settings → Shared limits. Exports one file with the limits of the mill type and its version (the instant of the last change). Each phone imports it with the supervisor PIN. Only a newer version is applied; changes are logged. Each new sample stores the limits version in force. **Confidential:** the limits file must not go into the repository.
- Fix: the master can be re-imported with the same file after a wrong PIN.

