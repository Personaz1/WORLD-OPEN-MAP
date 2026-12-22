// Dated annual planning reference; not observed production or present operating status.
export const WATER_PLAN=Object.freeze({
 referenceCapacityHm3:80,plannedCapacityHm3:120,decisionDate:'2023-12-12',
 capacitySource:'https://www.miteco.gob.es/es/prensa/ultimas-noticias/2023/12/el-consejo-de-ministros-autoriza-las-obras-de-ampliacion-de-la-d.html',
 environmentalSource:'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2022-3039',
 allocationSource:'https://www.chsegura.es/es/confederacion/prensa-publicaciones-y-difusion/noticias/La-CHS-inicia-la-tramitacion-de-una-nueva-concesion-de-20-hm-ano-de-la-desaladora-de-Torrevieja/',
 referenceRecovery:0.45
});
export function annualWaterBudget({capacityHm3,productionHm3,publicHm3,recovery=0.45,energyKwhPerM3=4}){
 if(![capacityHm3,productionHm3,publicHm3,recovery,energyKwhPerM3].every(Number.isFinite)||capacityHm3<=0||productionHm3<0||productionHm3>capacityHm3||publicHm3<0||publicHm3>productionHm3||recovery<=0||recovery>1||energyKwhPerM3<=0)throw Error('Invalid annual water scenario');
 const irrigationHm3=productionHm3-publicHm3,seawaterHm3=productionHm3/recovery,brineHm3=seawaterHm3-productionHm3;
 return {kind:'scenario',capacityHm3,productionHm3,publicHm3,irrigationHm3,seawaterHm3,brineHm3,energyGwh:productionHm3*energyKwhPerM3};
}
