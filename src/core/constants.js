// constants
// Event / project / area colors (pastel palette from the spec). Index order is relied on by the demo data.
const PALETTE=['#FEA8BF','#F15780','#80D2F9','#FEC30B','#FD8206','#C7B5F4','#7DE5E6','#90E696','#B4B4B4'];
const PNAME=['Rose','Pink','Blue','Yellow','Orange','Lavender','Turquoise','Green','Graphite'];
const NEUTRAL='#B4B4B4';
const ACCENTS=['#F15780','#242424','#3E9FD8','#E27396'];
const PRI=['None','Low','Medium','High','Urgent'];
const STAT={inbox:'Inbox',todo:'Not started',doing:'In progress',done:'Completed',archived:'Archived'};
const REMS=[[null,'None'],[0,'At time of event'],[5,'5 minutes before'],[10,'10 minutes before'],[15,'15 minutes before'],[30,'30 minutes before'],[60,'1 hour before'],[1440,'1 day before']];
const SCOPES={week:'Week',month:'Month',quarter:'Quarter',year:'Year'};
const GTYPES={numeric:'Numeric (e.g. 0/10)',percent:'Percentage',checklist:'Checklist',binary:'Done / not done'};

export { PALETTE, PNAME, NEUTRAL, ACCENTS, PRI, STAT, REMS, SCOPES, GTYPES };
