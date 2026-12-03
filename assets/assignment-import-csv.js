// CSV UTF-8 gerado por Excel/LibreOffice, separadores ; ou ,.
export function parseAssignmentCsv(raw){
 if(typeof raw!=="string"||raw.length>2000000)throw Error("CSV inválido ou muito grande.");
 const text=raw.replace(/^\uFEFF/,""),first=text.split(/\r?\n/,1)[0],sep=first.includes(";")?";":",",rows=[];let row=[],field="",quoted=false,after=false;
 const push=()=>{row.push(field);field="";after=false},end=()=>{push();if(row.some(x=>x.trim()))rows.push(row);row=[]};
 for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;after=true}}else field+=c;continue}if(after&&c!==sep&&c!=="\r"&&c!=="\n")throw Error("CSV inválido após aspas.");if(c==='"'){if(field.length)throw Error("Aspas inválidas.");quoted=true}else if(c===sep)push();else if(c==="\r"||c==="\n"){if(c==="\r"&&text[i+1]==="\n")i++;end()}else field+=c}
 if(quoted)throw Error("Aspas não fechadas.");if(field||row.length||after)end();
 const header=rows.shift()?.map(x=>x.trim().normalize("NFD").replace(/\p{M}/gu,"").toLowerCase());if(!header||header.join(",")!=="email,ano,serie,turma,disciplina")throw Error("Cabeçalho esperado: email;ano;serie;turma;disciplina.");
 if(!rows.length||rows.length>500)throw Error("Informe de 1 a 500 atribuições.");
 const seen=new Set();
 return rows.map((r,i)=>{if(r.length!==5)throw Error("Quantidade de colunas inválida no registro "+(i+1));const [email,year,grade,classroom,subject]=r.map(x=>x.trim());if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||!/^(20[2-9]\d|2100)$/.test(year)||Number(year)<2027||!grade||grade.length>80||!classroom||classroom.length>80||!subject||subject.length>120||r.some(x=>/[\u0000-\u001f\u007f]/.test(x)))throw Error("Dados inválidos no registro "+(i+1)+". Ano permitido: 2027 a 2100.");const key=JSON.stringify([email.toLowerCase(),year,grade.toLowerCase(),classroom.toLowerCase(),subject.toLowerCase()]);if(seen.has(key))throw Error("Atribuição duplicada no registro "+(i+1));seen.add(key);return {email:email.toLowerCase(),academic_year:Number(year),grade,classroom,subject}});
}
