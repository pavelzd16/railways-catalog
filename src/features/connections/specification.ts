import type { TableCell } from 'pdfmake/interfaces'
import type { Estimate } from './estimate.ts'
import { picture } from './guide.ts'

async function illustration(id:string) {
  const img = new Image()
  img.src = picture(id, 'assembly')
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = 750
  canvas.height = 500
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg',.92)
}

export async function saveSpecification(id:string, e:Estimate, link:string) {
  const [{default:pdf},{default:fonts},image] = await Promise.all([
    import('pdfmake/build/pdfmake'), import('pdfmake/build/vfs_fonts'), illustration(id),
  ])
  pdf.addVirtualFileSystem(fonts)
  const dark = '#153448'
  const body: TableCell[][] = [
    ['Детали крепления','На узел, шт.','Всего, шт.'].map((text,index) => ({
      text, bold:true, color:'white', fillColor:dark, alignment:index?'right':'left', margin:[4,4],
    })),
    ...e.rows.map((row,i) => [row.name,String(row.count),row.total.toLocaleString('ru-RU')].map((text,index):TableCell => ({
      text, fillColor:i%2 ? '#f0f5f8':'white', alignment:index?'right':'left', margin:[4,4],bold:index===2,
    }))),
  ]
  await pdf.createPdf({
    pageSize:'A4', pageMargins:[40,36,40,44], defaultStyle:{fontSize:10,color:dark},
    info:{title:'Спецификация · '+e.name,author:'#ПроРельс'},
    footer:(page,pages)=>({text:'#ПроРельс     /     Справочная спецификация                                         '+page+' из '+pages,margin:[40,8],color:'#5a7383',fontSize:9}),
    content:[
      {text:[{text:'#Про',color:'#dc570c'},'Рельс'],bold:true,fontSize:19},
      {text:'Спецификация крепления',bold:true,fontSize:23,margin:[0,14,0,9]},
      {columns:[
        {width:'*',stack:[{text:e.name,bold:true,fontSize:14},{text:e.standard,margin:[0,9,0,9]},{text:e.basis},
          {text:'Всего узлов — '+e.total.toLocaleString('ru-RU'),bold:true,fontSize:13,margin:[0,6,0,0]}]},
        {image,width:203},
      ],columnGap:12,margin:[0,0,0,14]},
      {table:{headerRows:1,widths:['*',80,84],body},layout:'noBorders'},
      {text:e.notes.join(' '),margin:[0,15,0,12],color:'#425d71',lineHeight:1.28},
      {text:'Открыть узел в 3D на prorelsa.ru',link,color:'#155c8b',decoration:'underline'},
    ],
  }).download('ProRels-'+id+'-'+e.total+'.pdf')
}
