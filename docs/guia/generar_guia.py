#!/usr/bin/env python3
# Genera la guia de instalacion de Recer Studio (necesita reportlab).
#
#   python docs/guia/generar_guia.py 1.6.0 "salida.pdf"
import sys
from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle
RAIZ=Path(__file__).resolve().parents[2]
pdfmetrics.registerFont(TTFont("Mont",str(RAIZ/"packages/app/src/assets/fonts/Montserrat-Bold.ttf")))
GOLD=colors.HexColor("#B8892F"); DARK=colors.HexColor("#111113"); INK=colors.HexColor("#222222"); SOFT=colors.HexColor("#F6F1E6"); SOFT2=colors.HexColor("#FBF7EE"); GREY=colors.HexColor("#666666")
W,H=A4; M=20*mm; BAND=70*mm
body=ParagraphStyle("b",fontName="Helvetica",fontSize=10,leading=14.2,textColor=INK,spaceAfter=6)
h1=ParagraphStyle("h1",keepWithNext=1,fontName="Mont",fontSize=15,leading=19,textColor=DARK,spaceBefore=10,spaceAfter=5)
quote=ParagraphStyle("q",parent=body,fontSize=10.5,leading=15.5,spaceAfter=0)
def steps(items):
    rows=[[Paragraph(f'<font name="Mont" color="#B8892F" size="11">{i}</font>',body),Paragraph(t,body)] for i,t in enumerate(items,1)]
    t=Table(rows,colWidths=[9*mm,W-2*M-9*mm]); t.setStyle(TableStyle([("VALIGN",(0,0),(-1,-1),"TOP"),("BOTTOMPADDING",(0,0),(-1,-1),1),("TOPPADDING",(0,0),(-1,-1),1),("LEFTPADDING",(0,0),(-1,-1),0)])); return t
def bullets(items):
    rows=[[Paragraph('<font color="#B8892F">●</font>',body),Paragraph(t,body)] for t in items]
    t=Table(rows,colWidths=[6*mm,W-2*M-6*mm]); t.setStyle(TableStyle([("VALIGN",(0,0),(-1,-1),"TOP"),("BOTTOMPADDING",(0,0),(-1,-1),1),("TOPPADDING",(0,0),(-1,-1),1),("LEFTPADDING",(0,0),(-1,-1),0)])); return t
def box(title,text,bg=SOFT):
    t=Table([[Paragraph(f'<font name="Mont" size="9.5" color="#B8892F">{title}</font><br/><br/>{text}',quote)]],colWidths=[W-2*M])
    t.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,-1),bg),("LEFTPADDING",(0,0),(-1,-1),14),("RIGHTPADDING",(0,0),(-1,-1),14),("TOPPADDING",(0,0),(-1,-1),12),("BOTTOMPADDING",(0,0),(-1,-1),13),("LINEBEFORE",(0,0),(0,-1),3,GOLD)])); return t
POR_QUE=("¿POR QUÉ RECER?","En catalán, <i>recer</i> significa resguardo, abrigo y protección (<i>estar a recer</i> es estar a salvo de la intemperie). Toda obra artística necesita un espacio donde ser preservada, documentada y puesta en valor a lo largo del tiempo. Recer nace con esa vocación: ofrecer una infraestructura digital sólida para custodiar el archivo, la trazabilidad y la historia de cada pieza.")
def build(out,titulo,subtitulo,detalle,logo,blocks,pie):
    def cover(c,d):
        c.saveState(); c.setFillColor(DARK); c.rect(0,H-BAND,W,BAND,stroke=0,fill=1)
        c.drawImage(logo,M,H-56*mm,width=36*mm,height=36*mm,mask="auto")
        c.setFillColor(colors.HexColor("#F0F0F0")); c.setFont("Mont",24); c.drawString(M+46*mm,H-36*mm,titulo)
        c.setFillColor(colors.HexColor("#D6A64A")); c.setFont("Mont",12); c.drawString(M+46*mm,H-46*mm,subtitulo)
        c.setFillColor(colors.HexColor("#BBBBBB")); c.setFont("Helvetica",9.5); c.drawString(M+46*mm,H-53*mm,detalle)
        c.restoreState(); foot(c,d)
    def foot(c,d):
        c.saveState(); c.setFont("Helvetica",8); c.setFillColor(GREY); c.drawString(M,12*mm,pie); c.drawRightString(W-M,12*mm,str(d.page)); c.restoreState()
    doc=BaseDocTemplate(out,pagesize=A4,leftMargin=M,rightMargin=M,topMargin=18*mm,bottomMargin=20*mm,title=f"{titulo} – {subtitulo.title()}",author="Recer")
    f1=Frame(M,20*mm,W-2*M,H-BAND-26*mm,id="f1",leftPadding=0,rightPadding=0,topPadding=0,bottomPadding=0)
    f2=Frame(M,20*mm,W-2*M,H-38*mm,id="f2",leftPadding=0,rightPadding=0,topPadding=0,bottomPadding=0)
    doc.addPageTemplates([PageTemplate(id="first",frames=[f1],onPage=cover,autoNextPageTemplate="rest"),PageTemplate(id="rest",frames=[f2],onPage=foot)])
    S=[]
    for b in blocks:
        k=b[0]
        if k=="box": S.append(box(b[1],b[2])); S.append(Spacer(1,3))
        elif k=="box2": S.append(Spacer(1,4)); S.append(box(b[1],b[2],SOFT2)); S.append(Spacer(1,3))
        elif k=="h": S.append(Paragraph(b[1],h1))
        elif k=="p": S.append(Paragraph(b[1],body))
        elif k=="steps": S.append(steps(b[1]))
        elif k=="bullets": S.append(bullets(b[1]))
    doc.build(S)

VERSION,salida=sys.argv[1],sys.argv[2]
PERM=("SI macOS BLOQUEA ALGUNA CARPETA","Pasa seguido con las carpetas Escritorio, Documentos o Descargas. Abrí <b>Ajustes del Sistema → Privacidad y Seguridad → Archivos y Carpetas</b>, buscá Recer y activá el permiso para esa carpeta.")
build(salida,"RECER STUDIO","GUÍA DE INSTALACIÓN","Versión "+VERSION+"  ·  macOS (Intel y Apple Silicon) y Windows 10 / 11",str(RAIZ/"apps/desktop/src-tauri/icons/icon.png"),[
 ("box",)+POR_QUE,
 ("h","Antes de empezar"),
 ("p","Vas a necesitar el instalador para tu sistema y los datos de tu compra: el <b>mail</b> con el que compraste y la <b>clave</b> que te llegó por correo (tiene la forma RECER-XXXX-XXXX). Tu licencia sirve para <b>2 computadoras</b>, de cualquier mezcla entre Mac y Windows. Hace falta internet para activar y, de vez en cuando, para que el programa verifique la licencia; para trabajar no: todo lo que cargues queda guardado en tu computadora."),
 ("h","1. Instalar en Mac"),
 ("steps",["Hacé doble clic en el archivo <b>Recer Studio_"+VERSION+"_universal.dmg</b>. Sirve para Macs con procesador Intel y con chip de Apple. Se abre una ventana con el ícono de Recer y la carpeta Aplicaciones.","Arrastrá <b>Recer</b> a la carpeta <b>Aplicaciones</b>.","Cuando termine de copiar, cerrá la ventana y expulsá el disco de instalación desde el Finder."]),
 ("p","Por ahora el programa no está firmado con una cuenta de desarrollador de Apple, así que macOS muestra un aviso la primera vez. Es normal y se resuelve una sola vez:"),
 ("steps",['Abrí <b>Aplicaciones</b> y abrí <b>Recer</b> con doble clic. En el aviso tocá <b>Listo</b> (no <i>Trasladar a la papelera</i>).', 'Enseguida andá a <b>Ajustes del Sistema → Privacidad y seguridad</b> y bajá hasta <b>Seguridad</b>. El botón aparece solo después de haber intentado abrir el programa, y dura alrededor de una hora.', 'Tocá <b>Abrir igualmente</b> al lado del aviso sobre Recer y poné la contraseña de tu Mac.']),
 ('box2', 'SI NO APARECE «ABRIR IGUALMENTE»', 'Abrí la aplicación <b>Terminal</b>, pegá esta línea y apretá Enter:<br/><br/><font name="Courier" size="9.5">xattr -dr com.apple.quarantine /Applications/Recer.app</font><br/><br/>Después abrí el programa normalmente. Esa línea le quita a este programa la marca de archivo descargado y saltea el control de Apple: usala solo con un instalador que hayas recibido directamente de quien te vendió Recer.'),
 ("h","2. Instalar en Windows"),
 ("steps",["Hacé doble clic en el instalador <b>Recer Studio_"+VERSION+"_x64-setup.exe</b>.","Si aparece el aviso azul <b>Windows protegió tu PC</b>, tocá <b>Más información</b> y después <b>Ejecutar de todas formas</b>. Aparece porque el programa todavía no está firmado con un certificado de Microsoft.","Seguí los pasos del instalador. Al terminar, Recer queda en el menú Inicio."]),
 ("h","3. Activar la licencia"),
 ("p","Al abrir el programa por primera vez aparece la pantalla <b>Activar licencia</b>:"),
 ("steps",["Escribí el <b>mail</b> de tu compra y la <b>clave</b> que recibiste, y tocá <b>Activar</b>.","Si todo sale bien, aparece <i>Licencia activada</i> y se abre el programa. La licencia define qué módulos tenés: <b>Recer Studio</b> (registro personal), <b>Recer Space</b> (galería) o la <b>Suite</b> (ambos)."]),
 ("box2","TU LICENCIA, EN 2 COMPUTADORAS","Cada computadora donde actives ocupa un lugar. Si cambiás de computadora, primero tocá <b>Desactivar esta computadora</b> en <b>Configuración → Licencia</b> y después activá en la nueva. Cada tanto el programa verifica la licencia por su cuenta; si pasa más de un mes sin conexión, te pide conectarte (<b>Verificar ahora</b>) y unos días antes te avisa."),
 ("box2","SI EL ABONO VENCE","Con el abono anual vencido el programa queda en <b>modo solo lectura</b>: podés ver y exportar todo lo que cargaste, pero no agregar cosas nuevas. Tus datos nunca se pierden; al renovar vuelve todo a la normalidad."),
 ("p","Si tenés una licencia del formato anterior (un archivo), tocá <b>Tengo un archivo de licencia (formato anterior)</b> y elegilo."),
 ("box2",)+PERM,
 ("h","4. Primer uso"),
 ("steps",["En la pantalla de presentación, tocá <b>Recer Studio</b> (o <b>Recer Space</b>, según tu licencia).","La primera vez, el programa te pide elegir una <b>carpeta de datos</b>: ahí se guardan la base de datos, las fotos de las obras y los archivos que genera.","Completá <b>Mis datos</b> (tu perfil como titular). Es obligatorio para poder seguir."]),
 ("box2","CUIDADO CON LA CARPETA DE DATOS","Elegí una carpeta de tu computadora o de un disco externo. <b>No uses una carpeta dentro de iCloud Drive, Dropbox, Google Drive ni OneDrive</b>: esos servicios sincronizan en segundo plano y pueden dañar la base de datos. El programa no hace copias de seguridad por su cuenta: en <b>Configuración → Copia de seguridad</b> elegí la carpeta de copias y tocá <b>Hacer copia de seguridad ahora</b> de vez en cuando."),
 ("h","5. Certificados de autenticidad"),
 ("p","Desde cada copia podés preparar su certificado, con vista previa. Además de la hoja simple, hay una <b>hoja doble</b> (A4 o Carta, apaisada): a la derecha el certificado y, a la izquierda, la foto de la obra (con la opción de girarla) o un texto que escribas. Con los botones de arriba de la vista previa podés ver la hoja izquierda, la derecha o ambas."),
 ("h","6. Conectar con Lightroom Classic (opcional)"),
 ("p","Recer funciona solo, sin Lightroom. Si lo usás, podés instalar un complemento para mandar una foto directamente a <b>Nueva obra</b>:"),
 ("steps",["En Recer, tocá el ícono de engranaje (<b>Configuración</b>) y buscá el grupo <b>Lightroom Classic</b>.","Tocá <b>Instalar complemento</b> y reiniciá Lightroom Classic.","Para mandar una foto: <b>Biblioteca → Extras de plug-in → Cargar obra en Recer Studio…</b>"]),
 ("p","La obra que llega desde Lightroom queda con <b>Incluido en Lightroom Classic</b> en <b>Sí</b>. En las que cargás de otra forma ese campo lo elegís vos."),
 ("h","¿Y si ya tenías Galeris Studio?"),
 ("p","Recer es el nuevo nombre de Galeris. Tus datos se conservan: al instalar Recer vas a encontrar tu carpeta de datos y tus obras como antes, y las licencias ya emitidas siguen siendo válidas. Si tenías instalado el complemento de Lightroom anterior, Recer lo reemplaza al instalar el nuevo."),
 ("h","Más ayuda"),
 ("p","En cada sección, el botón rojo <b>?</b> ofrece un <b>Recorrido visual</b> o <b>Buscar en el manual</b>. El <b>Manual del usuario</b> está también en la pantalla de presentación, en español e inglés, con buscador y la opción de generarlo en PDF."),
],"Recer Studio · Guía de instalación")
