'use strict';
// Normalize common spacing, invisible characters and accents before filtering.
module.exports=function allowed(value){
 const normalized=value.normalize('NFKD').toLowerCase().replace(/[\p{Cf}\p{M}]/gu,'').replaceAll('ı','i');
 if(/https?:|www\s*\.|discord\.gg|t\.me\//i.test(normalized))return false;
 const clean=normalized.replace(/[^\p{L}\p{N}]+/gu,' ');
 if(/(?:^| )(?:fuck\w*|shit|bitch|nigg[ae]r?|cunt|faggot|orospu|siktir\w*|amk|aq)(?: |$)/.test(clean))return false;
 return !/(?:killyourself|gokillyourself|kendinioldur|siktirgit|aminakoy|fuckyou|sendnudes)/.test(clean.replaceAll(' ',''))
}
