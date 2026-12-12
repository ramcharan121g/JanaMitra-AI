import translations from './translations.json' with {type:'json'}
export const names={en:'English',te:'తెలుగు',hi:'हिन्दी',ta:'தமிழ்'}
export function detect(q,fallback='en'){
 return /[ఀ-౿]/.test(q)?'te':/[ऀ-ॿ]/.test(q)?'hi':/[஀-௿]/.test(q)?'ta':fallback
}
export function localize(row,lang){
 if(lang!=='hi'&&lang!=='ta')return row
 const [summary,question='',docs='',office='']=translations[lang][row[0]]
 const copy=row.slice()
 copy[3]=summary
 if(row[5]){copy[5]=question;copy[7]=docs;copy[10]=office}
 return copy
}
