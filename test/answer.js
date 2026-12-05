export const answer = (infos, { status = 0, desc = 'OK' } = {}) =>
  '<S:Envelope xmlns:S="http://schemas.xmlsoap.org/soap/envelope/"><S:Body>' +
  '<ns2:GetPlanificationInfosForDateResponse><planificationInfosForDateResponse>' +
  `<responseStatus>${status}</responseStatus><responseDesc>${desc}</responseDesc><planificationInfos>` +
  infos
    .map(
      ([id, code]) =>
        `<planificationInfo><coteRueId>${id}</coteRueId><codeStatus>${code}</codeStatus>` +
        '<etatStatutLibelleFrancais>x</etatStatutLibelleFrancais>' +
        '<etatStatutLibelleAnglais>x</etatStatutLibelleAnglais>' +
        '<dateMaj>2026-12-05T08:00:00</dateMaj></planificationInfo>',
    )
    .join('') +
  '</planificationInfos></planificationInfosForDateResponse></ns2:GetPlanificationInfosForDateResponse></S:Body></S:Envelope>';
