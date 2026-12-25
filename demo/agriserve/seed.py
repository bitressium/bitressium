# Made-up records for AgriServe demos and screenshots. The tables were worked out from the app's queries.
# Every farmer, address, phone number and typhoon is invented. Never load this into a database with real
# records: schema.sql drops and recreates agriserve_demo.
#
#   python3 seed.py "$(php -r 'echo password_hash("choose-a-password", PASSWORD_DEFAULT);')" > demo.sql
#   mariadb -e "set global sql_mode=''" && mariadb < demo.sql
#
# Log in as officer with the password you chose.
import os, random, sys, datetime as d
R=random.Random(11); T=d.date(2026,12,25); HASH=sys.argv[1]
bars="Bigbiga,Bulalaan,Castro,Duplas,Ilocano,Ipet,Maliclico,Namaltugan,Old Central,Poblacion,Porporiket,San Francisco Norte,San Francisco Sur,San Jose,Turod".split(',')
men="Andres,Bayani,Carlito,Danilo,Emilio,Fermin,Gregorio,Hilario,Isagani,Jacinto,Leandro,Mariano,Nestor,Ruben,Silvestre,Tomas".split(',')
women="Amihan,Corazon,Delia,Elena,Gloria,Imelda,Josefa,Ligaya,Marites,Nenita,Perla,Rosalie,Teresa,Vilma".split(',')
last="Narra,Molave,Kamagong,Yakal,Banaba,Talisay,Santan,Bakawan,Anahaw,Dapdap,Lauan,Mabolo,Ipil,Tindalo".split(',')
q=lambda v:'NULL' if v is None else str(v) if isinstance(v,(int,float)) else "'"+str(v).replace("'","''")+"'"
out=[]
def ins(t,**k): out.append(f"INSERT INTO `{t}` ({','.join('`'+c+'`' for c in k)}) VALUES ({','.join(map(q,k.values()))});")
print(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'schema.sql')).read())
ins('users',user_id=1,username='officer',password=HASH); ins('user_details',user_id=1,firstname='Demo',lastname='Officer')
crops=['Rice','Corn','Tobacco','Mungbean','Peanut','Tomato','Eggplant','Mango']
for i,c in enumerate(crops,1): ins('crops',crop_id=i,crop_name=c)
for i,c in enumerate(['Irrigated','Rainfed upland','Rainfed lowland'],1): ins('farm_type',farm_type_id=i,farm_type=c)
own=['certificateOfTitle','taxDeclaration','emancipationPatent','freePatent','homesteadPatent','individualCertificateOfLand']
land=plant=0
for n in range(1,127):
    m=R.random()<.62; f=R.choice(men if m else women); s=R.choice(last); b=R.choices(bars,weights=[3,4,3,2,7,2,4,6,5,8,3,4,4,3,6])[0]
    wed=R.random()<.75; fem=R.randint(1,3); mal=R.randint(1,3)
    ins('farmer_info',farmer_id=n,firstname=f,middlename=R.choice(last),surname=s,extension_name='',address=f'{R.randint(1,90)}, Sample Street, {b}, Sudipen, La Union',sex='Male' if m else 'Female',mobile_number=f'0900000{n:04}',date_of_birth=T-d.timedelta(R.randint(26*365,72*365)),place_of_birth='Sudipen, La Union',religion='Sample',civil_status='Married' if wed else 'Single',highest_formal_education=R.choice(['elementary','high_school','high_school','college']),mother_maiden_name=f'{R.choice(women)} {R.choice(last)}',spouse_name=f'{R.choice(women if m else men)} {s}' if wed else '',is_pwd='No',is_4ps=R.choice(['Yes','No','No']),is_ip='No',indigenous_group='',has_government_id='0',government_id_type='',government_id_number='',is_associated=R.choice(['Yes','No']),association_name='Sample Farmers Association',is_household_head='Yes',household_owner=f'{f} {s}',household_head_name=f'{f} {s}',household_head_relationship='',living_household_members=fem+mal,no_of_female=fem,no_of_male=mal,emergency_contact_name=f'{R.choice(women)} {s}',emergency_contact_number=f'0900001{n:04}',profile_image='')
    for _ in range(R.choice([1,1,1,2])):
        land+=1; ins('farmer_land_info',farmer_land_id=land,farmer_id=n,land_area=round(R.uniform(.25,2.6),2),location=f'{R.choice([b,b,R.choice(bars)])}, Sudipen',agrarian_reform_beneficiary=R.randint(0,1),ownership_type=R.choice(own),within_ancestral_domain=0,ownership_document_number=f'SAMPLE-{land:04}')
        plant+=1; ins('cultivated_plants',cultivated_plants_id=plant,land_id=land,crop_id=R.choices(range(1,9),weights=[9,7,4,3,2,2,2,1])[0],size=str(round(R.uniform(.2,2),1)),farm_type=R.randint(1,3))
for i,n in enumerate(R.sample(range(1,127),24),1): ins('agri_assistance',agri_assistance_id=i,farmer_id=n,farm_assistance=R.choice(['Certified rice seeds, 2 bags','Hybrid corn seeds, 1 bag','Fertilizer, 3 bags','Vegetable seed pack','Use of hand tractor']))
for i,n in enumerate(R.sample(range(1,127),14),1): ins('agri_adversity',agri_adversity_id=i,farmer_id=n,commodity=R.choice(crops[:4]),areas_affected=f'{round(R.uniform(.2,1.8),1)} ha',typhoon=R.choice(['Sample Typhoon A','Sample Typhoon B']),date='2026-08-14')
for i,(a,b) in enumerate([('2026-07-08','2026-07-10'),('2026-08-13','2026-08-15'),('2026-10-02','2026-10-03')],1):
    ins('typhoon_report',typhoon_id=i,typhoon_name=f'Sample Typhoon {"ABC"[i-1]}',typhoon_in=a,typhoon_out=b)
    for br in bars[:]:
        if br in ('Castro','Ipet','Duplas') and i!=2: continue
        k=R.randint(2,26); ins('typhoon_details',typhoon_id=i,barangay=br,affected_farmers=k,area_affected=round(k*R.uniform(.3,1.1),2))
print('\n'.join(out))
