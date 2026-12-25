# Made-up records for VaxKid demos and screenshots. The tables were worked out from the app's queries.
# Every name, address and phone number is invented. Never load this into a database with real records:
# schema.sql drops and recreates vaxkid_demo.
#
#   python3 seed.py "$(php -r 'echo password_hash("choose-a-password", PASSWORD_DEFAULT);')" > demo.sql
#   mariadb -e "set global sql_mode=''" && mariadb < demo.sql
#
# Log in as mho (health officer) or midwife1 to midwife4 with the password you chose.
import random, sys, datetime as d
R=random.Random(7); T=d.date(2026,12,25)
bars="Ag-aguman,Ambalayat,Baracbac,Bario-an,Baritao,Becques,Bimmanga,Bio,Bitalag,Borono,Bucao East,Bucao West,Cabaroan,Cabugbugan,Cabulanglangan,Dacutan,Dardarat,Del Pilar,Farola".split(',')
girls="Althea,Amihan,Bea,Celina,Dalisay,Elara,Hiraya,Isla,Jasmin,Kaya,Ligaya,Luna,Mayumi,Mira,Nadia,Odessa,Perla,Rhea,Selah,Tala".split(',')
boys="Adrian,Bayani,Caleb,Datu,Elias,Felix,Gabriel,Hugo,Isagani,Jairo,Kidlat,Lakan,Mateo,Noel,Oscar,Paolo,Rafael,Silas,Tomas,Uriel".split(',')
moms="Alma,Corazon,Delia,Elena,Gloria,Imelda,Josefa,Karina,Lorna,Marites,Nenita,Rosalie,Teresa,Vilma".split(',')
dads="Andres,Benito,Carlito,Danilo,Emilio,Fermin,Gregorio,Hilario,Ismael,Jacinto,Leandro,Mariano".split(',')
last="Sampaguita,Narra,Molave,Kamagong,Ilang,Santan,Banaba,Talisay,Bakawan,Yakal,Anahaw,Dapdap,Lauan,Kalachuchi,Mabolo".split(',')
q=lambda v:'NULL' if v is None else str(v) if isinstance(v,(int,float)) else "'"+str(v).replace("'","''")+"'"
out=[]
def ins(t,**k): out.append(f"INSERT INTO `{t}` ({','.join('`'+c+'`' for c in k)}) VALUES ({','.join(map(q,k.values()))});")
print(open(__file__.replace('seed.py','schema.sql')).read())
HASH=sys.argv[1]
ins('users',id=1,username='mho',email='mho@example.com',password=HASH,role='mho')
ins('rhu',id=1,user_d=1,firstname='Demo',middlename='',lastname='Officer',position='Municipal Health Officer',address='Sample address',contact_number='09000000001',assigned_barangay='All')
for i,(f,l) in enumerate([('Marites','Narra'),('Lorna','Yakal'),('Teresa','Santan'),('Delia','Banaba')]):
    u=i+2; ins('users',id=u,username=f'midwife{i+1}',email=f'midwife{i+1}@example.com',password=HASH,role='midwife')
    ins('rhu',id=u,user_d=u,firstname=f,middlename='S.',lastname=l,position='Midwife',address='Sample address',contact_number=f'0900000000{u}',assigned_barangay=','.join(bars[i*5:i*5+5]))
vax=[('BCG',0),('Hep B',0),('PENTA 1',6),('OPV 1',6),('PCV 1',6),('PENTA 2',10),('OPV 2',10),('PCV 2',10),('PENTA 3',14),('OPV 3',14),('PCV 3',14),('IPV 1',14),('IPV 2',39),('MCV 1',39),('MCV 2',52)]
for i,(n,_) in enumerate(vax,1):
    ins('vaccines',id=i,name=n,quantity=R.randint(18,140),dosage='0.05 ml' if n=='BCG' else '2 drops' if n.startswith('OPV') else '0.5 ml',origin='Sample supplier',manufacture_date=T-d.timedelta(R.randint(150,320)),expiration_date=T+d.timedelta(R.randint(90,620)))
cid=nid=0
for n in range(148):
    cid+=1; bar=R.choices(bars,weights=[(i*7)%9+2 for i in range(len(bars))])[0]; g=R.random()<.5; ln=R.choice(last)
    b=T-d.timedelta(R.randint(5,1150)); fn=R.choice(girls if g else boys)
    w,l=round(R.uniform(2.6,3.8),1),R.randint(47,53)
    ins('child_info',child_id=cid,child_firstname=fn,child_middlename=R.choice(last),child_lastname=ln,birth_date=b,birth_time=f'{R.randint(0,23):02}:{R.choice([0,10,15,30,45]):02}',birth_place='Tagudin, Ilocos Sur',gender='Female' if g else 'Male',hospital='Sample Hospital',obstetrician='Dr. Sample',pediatrician='Dr. Sample',mother_name=f'{R.choice(moms)} {ln}',father_name=f'{R.choice(dads)} {ln}',address=f'{bar}, Tagudin, Ilocos Sur',barangay=bar,contact_number=f'0900000{cid:04}',typeofdelivery=R.choice(['Normal','Normal','Cesarean']),weight=w,length=l,head_circumference=R.randint(33,36),chest_circumference=R.randint(31,34),blood_type=R.choice(['O+','A+','B+','AB+']),eye_color='Brown',hair_color='Black',distinguishing_marks='None',newborn_screening_date=b+d.timedelta(2))
    if R.random()<.13: continue
    stop=R.random()<.2
    for i,(v,wk) in enumerate(vax,1):
        day=b+d.timedelta(weeks=wk,days=R.randint(0,6))
        if day>T or (stop and wk>10): break
        ins('child_vaccine',child_id=cid,vaccine_id=i,datetime=f'{day} 09:{R.randint(0,59):02}:00')
        m=(day-b).days/30.4; nxt=next((b+d.timedelta(weeks=x) for _,x in vax if x>wk),None); nid+=1
        ins('doctor_notes',id=nid,child_id=cid,doctor_name='Marites S. Narra',consultation_date=day,age=f'{int(m)//12} year/s old, {int(m)%12} month/s',height=round(l+m*1.9,1),weight=round(w+m*.55,1),head_circumference=round(34.5+m*.7,1),chest_circumference=round(33+m*.7,1),vaccine_administered=i,notes=R.choice(['No reaction observed.','Mild fever expected. Advised rest.','Healthy, feeding well.']),next_visit=nxt)
for i,(b_,off,s) in enumerate([('Bio',-17,1),('Farola',-10,1),('Borono',-4,1),('Baritao',3,0),('Cabaroan',5,0),('Del Pilar',-22,1),('Becques',-14,1),('Dacutan',-8,1)],1):
    x=T+d.timedelta(off); ins('schedule',schedule_id=i,message=f'Good day. Routine immunization for Barangay {b_} is on {x:%B} {x.day}. Please bring your child\'s record.',start_date=f'{x} 08:00:00',end_date=f'{x} 16:00:00',barangay=b_,status='sent' if s else 'not_sent')
    if s: ins('notification',message=f'A notice to Barangay {b_}, has been sent successfully',datetime=f'{x-d.timedelta(1)} 08:00:00')
for i,a in enumerate(['has logged in','has added a new vaccine','has set a schedule','has added a new child in to the database','has edited a vaccine','has logged in']): ins('logs',user=1,activity=a,date_created=f'{T-d.timedelta(i)} 09:1{i}:00')
print('\n'.join(out))
