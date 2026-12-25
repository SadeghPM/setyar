"""Original joint-coordinate schematics. Each panel uses a 120 x 120 grid."""
from PIL import Image,ImageDraw
from math import hypot
def panel(draw,offset,row,end):
    p=row['pose']; gear=row['gear'].split('+')[0]
    def pick(a,b):return b if end else a
    def xy(a):return tuple(round(4*k) for k in (offset+a[0],a[1]))
    def line(points,color,width=4):
        draw.line([xy(x) for x in points],color,width*4,joint='curve')
        for q in points: dot(q,width/2,color)
    def dot(q,r,color):
        x,y=xy(q);r=int(4*r)
        draw.ellipse((x-r,y-r,x+r,y+r),fill=color)
    bright='#65ebc5';white='#e5edf8';dim='#698198';steel='#415263';gold='#ffbd68'
    def rail(*points):line(points,steel,4)
    rail((9,110),(111,110))
    # shoulder, hip, knee, ankle, elbow, hand
    S,H,K,A,E,W=(57,33),(57,66),(58,86),(56,106),(59,52),(62,70)
    far=None;arms=None;front=False;load=True;head=None
    seated=(52,42),(52,72),(76,73),(78,106)
    if p in ['squat','front','goblet','lunge','jump','step','dead','hinge','bent','kick','rear','supported','backext']:
        if p in ['hinge','bent','kick','rear','supported','backext','dead'] and (p in ['bent','kick','rear','supported'] or end==(p!='dead')):
            S,H,K,A=(73,57),(40,66),(58,83),(54,106)
            if p=='dead':S,H,K=(70,64),(39,78),(65,86)
            E,W=(73,S[1]+17),(72,S[1]+34)
            if p in ['bent','supported'] and end:E,W=(56,48),(53,65)
            if p=='hinge' and gear=='band':E,W=(79,74),(68,53)
            if p=='supported':rail((34,78),(84,62))
            if p=='kick':E,W=(55,56),pick((55,74),(37,55))
            if p=='rear' and end:E,W=(64,43),(52,31)
            if p=='backext':E,W=(67,71),(70,57)
        if p=='backext':rail((40,72),(57,72));load=False
        if p in ['squat','front','goblet','jump'] and end==(p!='jump'):
            S,H,K,A=(55,53),(37,81),(69,81),(58,106)
        if p=='jump' and end:S,H,K,A,E,W=(55,25),(55,56),(56,76),(56,95),(74,23),(87,12)
        if p=='lunge' and end:
            S,H,K,A=(58,52),(55,79),(84,80),(85,106)
            far=[H,(47,103),(20,105)]
        if p=='step':
            rail((70,106),(70,83),(103,83),(103,106))
            K,A=(79,63),(79,80);far=[H,(50,85),(49,106)]
            if end:S,H,K,A,E,W=(76,25),(76,48),(78,64),(78,80),(78,42),(80,59);far=[H,(58,65),(55,84)]
        elif p in ['squat','jump','lunge','hinge','front','goblet']:
            if p=='hinge' and gear=='b':E,W=(62,51),(64,69)
            elif p=='jump' and end:pass
            elif gear in ['b','band'] or p in ['front','goblet']:
                E,W=(S[0]+15,S[1]+13),(S[0]+(10 if p in ['front','goblet'] else -2),S[1]+1)
            elif gear=='x' and not(p=='jump' and end):E,W=(S[0]+18,S[1]),(S[0]+36,S[1])
            elif gear!='x':E,W=(S[0]+3,S[1]+16),(S[0]+6,S[1]+32)
    elif p in ['press','incline','fly','inclinefly','floor','skull','decline']:
        y={'floor':101,'decline':83,'incline':46,'inclinefly':46}.get(p,72)
        S,H,K,A=(33,y),(68,101 if p=='floor' else 73),(94,83),(100,106)
        if p=='floor':K=(89,79)
        else:rail((17,y+5),(68,78),(81,78));rail((42,80),(42,106))
        E,W=pick(((45,y+12),(45,y-9)),((34,y-18),(34,y-37)))
        if 'fly' in p:E,W=pick(((48,y-4),(67,y-8)),((40,y-19),(34,y-37)))
        if p=='skull':E,W=(34,y-19),pick((16,y-15),(33,y-39))
    elif p in ['push','mountain','inclinepush','declinepush','inverted','super','bird','donkey']:
        S,H,K,A,E,W=(78,68),(46,84),(28,94),(11,105),(78,87),(78,106)
        if end and p!='mountain':S,H,K,E=(78,91),(46,97),(28,101),(62,95)
        if p=='inclinepush':
            rail((72,75),(104,75));rail((88,75),(88,106))
            W=(82,72);E=pick((78,55),(65,63));S=pick((76,37),(81,56));H=pick((49,63),(50,78));K=(29,91)
        if p=='declinepush':
            rail((8,83),(25,83));A=(12,80);K=(30,80);H=pick((47,76),(47,85))
        if p=='mountain' and end:far=[H,K,A];K,A=(69,97),(47,105)
        if p=='inverted':
            rail((69,48),(92,48));S,H,K,A=pick(((75,84),(44,94),(26,99),(10,106)),((70,56),(44,78),(26,94),(10,106)))
            E,W=pick((77,65),(57,42)),(79,48)
        else:head=(S[0]+14,S[1]+1)
        if p=='super':
            S,H,K,A,E,W=pick(((74,101),(46,101),(26,102),(9,102),(91,102),(108,102)),((73,92),(46,102),(26,97),(9,90),(89,86),(104,82)));head=(87,S[1]+3)
        if p in ['bird','donkey']:
            S,H,K,A,E,W=(74,70),(44,70),(43,104),(21,105),(75,88),(75,105);head=(88,70)
            far=[H,K,A]
            if end:
                K,A=(23,70),((6,70) if p=='bird' else (21,49))
                if p=='bird':head=(87,76);arms=[S,E,W];E,W=(93,67),(111,66)
    elif p in ['crunch','reverse','bug','bike','sit','long','tuck','bridge','thrust','twist']:
        S,H,K,A=(33,102),(66,102),(85,78),(98,106)
        if p in ['bridge','thrust']:
            if p=='thrust':rail((13,83),(36,83));S=(32,78);K=(90,77);A=(91,106)
            if end:H=(65,78 if p=='thrust' else 86);K=(90,72)
            E,W=(46,103),(62,103)
            if p=='thrust':E,W=(49,85),H
        else:
            if p in ['bug','reverse','bike','tuck']:K,A=(65,74),(93,74)
            if end and p in ['reverse','tuck']:H,K,A=(61,92),(47,68),(74,58)
            if end and p in ['crunch','bike','long','tuck','sit']:S=(38,84) if p!='sit' else (58,69)
            E,W=(S[0]+11,S[1]-14),(S[0]-7,S[1]-9)
            if p=='reverse':E,W=(49,104),(65,104)
            if p=='long':E,W=(21,S[1]-9),(7,S[1]-13)
            if p=='bug':
                E,W=(33,84),(33,64)
                if end:far=[H,K,A];arms=[S,E,W];K,A=(87,95),(111,91);E,W=(19,96),(5,91)
            if p=='bike' and end:far=[H,(89,93),(111,88)];K,A=(51,71),(74,63)
            if p=='twist':S=(45,74);E,W=pick(((60,80),(77,86)),((33,86),(21,94)))
    elif p in ['hang','knee','legup']:
        rail((35,10),(84,10));S,H,K,A,E,W=(56,39),(56,67),(56,86),(56,105),(69,27),(61,10)
        if end and p=='hang':S,H,K,A,E=(54,22),(55,51),(56,74),(47,93),(39,34)
        if end and p!='hang':K,A=(80,67),((82,88) if p=='knee' else (104,68))
    elif p in ['side','spread','abduct','adduct','abduction','shrug','cross','shoulder','military']:
        front=True
        S,H,K,A=(60,34),(60,66),(70,87),(73,106)
        E,W=(79,52),(81,70)
        if p in ['side','spread','cross'] and end!=(p=='cross'):E,W=(90,37),(109,36)
        elif p in ['spread','cross']:E,W=(79,46),(63,37)
        if p=='shrug' and end:S,E,W=(60,28),(82,46),(83,64);head=(60,18)
        if p in ['shoulder','military']:
            E,W=pick(((88,39),(88,20)),((76,21),(70,6)))
            if p=='shoulder':rail((41,72),(79,72))
        if p in ['abduct','adduct']:
            rail((40,71),(80,71));K,A=(66,85),(66,105)
            if end==(p=='abduct'):K,A=(88,79),(94,103)
        if p=='abduction' and end:far=[H,(50,87),(47,106)];K,A=(82,80),(100,91)
    elif p in ['prone','kneel']:
        if p=='prone':
            rail((18,83),(80,83));S,H,K,A,E,W=(29,76),(56,76),(80,76),pick((103,78),(81,50)),(32,94),(14,99)
        else:
            S,H,K,A,E,W=(66,45),(55,74),(66,104),(39,105),(83,51),(78,36)
            if end:S,E,W=(77,66),(83,84),(89,69)
    else:
        if p in ['chest','extend','ham','seatcalf','row','legpress','pull','seatabs','focus','seatedcurl','tricep']:
            S,H,K,A=seated;rail((37,78),(68,78));rail((49,78),(49,106))
            E,W=(62,58),(72,73)
        if p=='curl':W=pick((64,70),(69,35))
        elif p=='down':W=pick((79,49),(65,71))
        elif p=='overhead':E,W=(55,15),pick((38,24),(67,7))
        elif p=='pull':E,W=pick(((64,26),(73,9)),((38,57),(66,43)))
        elif p in ['row','chest','pallof','face','straight']:
            if p=='row':K,A=(80,76),(105,89)
            if end==(p in ['chest','pallof']):E,W=(S[0]+20,S[1]+3),(S[0]+40,S[1]+2)
            else:E,W=(S[0]-10,S[1]+17),(S[0]+10,S[1]+10)
            if p=='face' and end:E,W=(44,36),(69,24)
            if p=='straight':E,W=pick(((75,22),(93,11)),((66,50),(66,67)))
        elif p=='seatabs':S=pick(S,(73,51));E,W=(78,64),(72,44)
        elif p=='extend' or p=='ham':A=(102,74) if end==(p=='extend') else (68,104)
        elif p=='legpress':
            K,A=pick(((76,50),(94,65)),((78,62),(104,50)));rail((A[0]-5,A[1]-11),(A[0]+5,A[1]+11))
        elif p=='seatcalf' and end:K,A=(78,66),(80,100)
        elif p=='calf' and end:S,H,K,A,E,W=(57,26),(57,59),(58,79),(56,99),(59,45),(62,63)
        elif p=='raise' and end:E,W=(78,33),(97,33)
        elif p in ['focus','tricep','seatedcurl']:
            E=(70,58) if p!='seatedcurl' else (53,60)
            W=(E[0]+8,E[1]-17) if end!=(p=='tricep') else (E[0]+12,E[1]+15)
        else:assert p in ['calf','raise','seatcalf'],p
    if gear=='c':line([W,(108,10 if p in ['down','pull','straight','kneel'] else 90 if p in ['curl','overhead'] else 41)],dim,1)
    if gear=='band':line([W,A if p not in ['cross','spread','ham'] else (8,38)],gold,1)
    if not head:
        dx,dy=S[0]-H[0],S[1]-H[1];r=hypot(dx,dy);head=(S[0]+14*dx/r,S[1]+14*dy/r)
    mirror=lambda q:(120-q[0],q[1])
    if front:
        arms=[(48,S[1]),mirror(E),mirror(W)]
        if not far:far=[H,mirror(K),mirror(A)]
        line([(48,S[1]),(72,S[1])],white,8)
    if far:line(far,dim,7)
    if arms:line(arms,dim,6)
    line([H,K,A],white,7);line([A,(A[0]+7,min(107,A[1]+3))],bright,4)
    line([H,S],white,12);line([S,head],white,5);dot(head,8,white)
    line([(72,S[1]) if front else S,E,W],bright,6);dot(E,2,steel);dot(K,2,steel)
    if gear in ['b','ez','k','k/d','d','c'] and load:
        for q in ([W,mirror(W)] if front else [W]):
            dot(q,5 if gear=='b' else 4,gold);dot(q,1.6,steel)

def render(row):
    img=Image.new('RGB',(960,480),'#13212c');draw=ImageDraw.Draw(img)
    for i in [0,1]:panel(draw,120*i,row,i==1)
    draw.line((480,40,480,440),fill='#344756',width=3)
    img.resize((600,300),Image.Resampling.LANCZOS).save('exercises/'+str(row['id'])+'.webp',quality=84,method=6)
