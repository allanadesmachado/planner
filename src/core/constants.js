// constants
// Event / project / area colors (pastel palette from the spec). Index order is relied on by the demo data.
const PALETTE=['#FEA8BF','#F15780','#80D2F9','#FEC30B','#FD8206','#C7B5F4','#7DE5E6','#90E696','#B4B4B4'];
const PNAME=['Rosa','Pink','Azul','Amarelo','Laranja','Lavanda','Turquesa','Verde','Grafite'];
const NEUTRAL='#B4B4B4';
const ACCENTS=['#F15780','#242424','#3E9FD8','#E27396'];
const PRI=['Nenhuma','Baixa','Média','Alta','Urgente'];
const STAT={inbox:'Entrada',todo:'Não iniciada',doing:'Em andamento',done:'Concluídas',archived:'Arquivada'};
const REMS=[[null,'Nenhuma'],[0,'Na hora do evento'],[5,'5 minutos antes'],[10,'10 minutos antes'],[15,'15 minutos antes'],[30,'30 minutos antes'],[60,'1 hora antes'],[1440,'1 dia antes']];
const SCOPES={week:'Semana',month:'Mês',quarter:'Trimestre',year:'Ano'};
const GTYPES={numeric:'Numérica (ex.: 0/10)',percent:'Porcentagem',checklist:'Checklist',binary:'Feito / não feito'};

export { PALETTE, PNAME, NEUTRAL, ACCENTS, PRI, STAT, REMS, SCOPES, GTYPES };
