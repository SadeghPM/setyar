"""Three-dimensional exercise poses, viewed in matched start and finish frames."""
import os
import numpy as np
from PIL import Image,ImageDraw
from studio import Studio,v,unit,X,Y,Z,steel,chrome,dark,rubber,rim
from anatomy import person

def pose(row,end):
    scene=Studio()
    p=row['pose']; i=int(row['id']);g=row['gear'].split('+')[0]
    pick=lambda a,b:b if end else a
    rod,ball,bench,pad=scene.rod,scene.ball,scene.bench,scene.pad
    H=v(0,94); S=v(0,146)
    seated=p in 'shoulder pull row extend ham seatcalf chest seatabs tricep focus seatedcurl abduct adduct'.split()
    if seated:H,S=v(0,54),v(0,106)
    angle=36; pitch=12;head=None;rotation=0
    squat=p in ('squat','front','goblet','jump')
    supine=p in ('press','incline','fly','inclinefly','floor','skull','decline')
    floor=p in ('crunch','reverse','bug','bike','sit','long','tuck','bridge','thrust','twist')
    push=p in ('push','declinepush','inclinepush','mountain')
    bent=p in ('bent','kick','rear','supported')
    hang=p in ('hang','knee','legup')
    if squat:
        if end!=(p=='jump'):
            H,S=v(-26,52),v(-1,98)
            if p=='front':H,S=v(-18,53),v(-3,103)
        elif p=='jump':H+=Y*18;S+=Y*18
        if p=='goblet':angle=48
        if i==48:
            H,S=pick((v(-19,87),v(-42,134)),(v(-53,54),v(-76,101)))
            rod(v(-108,78,-22),v(-22,164,-22),5)
            pad(H-X*12-Y*6,S-X*11+Y*10,18)
            pad(v(-7,0),v(30,34),24)
            scene.bar(S+Y*4-X*13,Z,False,True)
    elif p=='lunge' and end:H,S=v(0,54),v(5,106)
    elif p=='step':
        H,S=pick((v(0,94),v(0,146)),(v(35,128),v(35,180)))
        bench(v(20,31),v(57,31),27)
    elif p=='hinge' and end:H,S=v(-20,89),v(26,113)
    elif p=='dead' and not end:H,S=v(-26,65),v(13,100)
    elif bent:
        H,S=v(0,89),v(48,109)
        if p=='supported':
            H,S=v(0,74),v(43,104)
            bench(v(-6,51),v(54,91))
        if i in (7,35):bench(v(-26,42,-15),v(90,42,-15),12)
        angle=-36 if i not in (7,35) else -23
        pitch=22
    elif p=='backext':
        H=v(0,82);S=pick(v(38,118),v(36,44))
        rod(v(-63,10),H,6,dark);pad(H-X*17-Y*13,H-X*4,16)
        rod(v(-60,11,-16),v(-60,11,16),7)
        angle=-30
    elif supine:
        H=v(0,54)
        S={'floor':v(-52,13),'decline':v(-50,39),'incline':v(-44,82),'inclinefly':v(-44,82)}.get(p,v(-52,54))
        if p=='floor':H=v(0,13)
        else:
            d=unit(S-H);bench(H+28*d*-1-13*Y if S[1]==54 else H-Y*13,S+30*d-Y*13)
            if S[1]!=54:pad(H-Y*13,H+X*22-Y*13)
        angle=pick(36,36) if p not in ('fly','inclinefly') else 57
        pitch=24 if p!='skull' else 12
    elif push:
        lift=32 if p=='inclinepush' else 0
        feet=34 if p=='declinepush' else 0
        S=v(0,(69 if p=="mountain" else pick(69,25))+lift)
        slope=np.arcsin((S[1]-14-feet)/139)
        H=S-52*v(np.cos(slope),np.sin(slope))
        if lift:bench(v(-15,28),v(25,28),40)
        if feet:bench(v(-157,30),v(-110,30))
        angle=34;pitch=9
    elif p=='inverted':
        S=pick(v(-9,33),v(-4,76));H=pick(v(42,25),v(42,50))
        rod(v(0,98,-62),v(0,98,62),2)
        for t in [-61,61]:rod(v(0,0,t),v(0,105,t),2,dark)
        angle=-33
    elif p in ['super','bird','donkey']:
        if p=='super':H=v(0,13);S=pick(v(52,13),v(51,24))
        else:H,S=v(0,53),v(50,66)
        angle=-30 if p!='bird' else 24;pitch=22
    elif floor:
        H,S=v(0,13),v(-52,13)
        if p=='bridge':H,S=v(-3,13),v(-55,13)
        pitch=27;angle=26
        if p=='thrust':
            bench(v(-73,35),v(-43,35),30)
            H,S=pick((v(0,21),v(-43,51)),(v(0,48),v(-52,51)))
        if p=='bridge' and end:H,S=v(-7,32),v(-55,13)
        if p in ['bridge','thrust']:angle=-34;pitch=14
        if p in ['crunch','sit','long','bike','tuck'] and end:S=v(-44,34) if p!='sit' else v(-21,60)
        if p in ['reverse','tuck'] and end:H=v(-4,25)
        if p in ['bike','twist'] and end:rotation=-.48
        if p=='twist':S=v(-32,53);rotation=pick(.65,-.65)
        if p not in ['bridge','thrust']:head=unit(S-H)+Y*.35
    elif hang:
        H,S=v(0,106),v(0,158)
        if p=='hang' and end:H+=Y*46;S+=Y*46
        rod(v(9,220,-60),v(9,220,60),2.6,chrome)
        angle=-52 if p=='hang' else 23
    elif p=='legpress':
        H,S=v(0,59),v(-40,92)
        pad(v(-54,90),v(-6,46));bench(v(-7,46),v(26,46))
        rod(v(25,12,-24),v(118,105,-24),4,dark)
        q=pick(v(55,83),v(87,108));q_foot=q-v(11,3)
        pad(q+v(-21,25),q+v(21,-25),25)
        scene.bar(q+X*9,Z,False,True)
    elif p=='prone':
        H,S=v(0,63),v(-51,58)
        bench(v(-73,43),v(37,49));angle=-32;pitch=24
    elif p=='kneel':
        H,S=pick((v(0,49),v(18,98)),(v(-6,47),v(42,63)))
        head=pick(v(1,.7),v(1,-.6))
    elif p=='calf':
        if end:H+=Y*7;S+=Y*7
        rod(v(24,0,-28),v(24,175,-28),5,dark)
        pad(S-Y*1-X*8,S+X*9+Y*5,26)
        rod(S+v(2,4,-25),v(24,S[1]+4,-28),4);angle=-33
    elif p=='abduction':
        angle=60
        rod(v(0,0,-60),v(0,97,-60),3)
        rod(v(-16,97,-60),v(18,97,-60),3)
    elif p=='shrug':S+=Y*(5 if end else 0);angle=-45 if g=='d' else 48
    if seated:
        if p=='seatedcurl':S=v(-18,103)
        if p=='seatabs' and end:S=v(28,92)
        if p=='row':S+=pick(v(6,-1),v(-6,0))
        bench(v(-12,41),v(32,41),16)
        if p not in ['pull','row','focus','seatabs']:
            pad(H-X*15,S-X*14+Y*6,16)
    if p in ('pull','row','straight','face','spread'):angle=-46
    if p in ('side','military','shoulder','abduct','adduct','cross','spread'):angle=65 if p!='spread' else -49
    if p in ('down','overhead','tricep','skull'):angle=-28
    if p=='hinge':angle=-27
    if p=='prone':angle=28;pitch=28
    if p=='ham':angle=18;pitch=5
    if p=='dead':angle=28
    if p=='curl':angle=55
    if p=='raise':angle=29
    if i==56:angle=-56
    if i in (0,95,29,70):angle=26;pitch=20
    if i in (27,1,71):angle=38;pitch=29
    if p=='skull':angle=18;pitch=5
    if p=='goblet':angle=33
    if p=='backext':angle=-13
    if p in ['bridge','thrust']:angle=-16;pitch=4
    if p=='overhead':angle=-45
    if p=='military' and g=='b':angle=42
    if p=='twist':pitch=29
    if p in ('spread','cross') and g=='band':pitch=30
    if i==84:angle=-45
    if p=='row':angle=-30
    if p=='face':angle=-34
    if p=='curl' and i==9:angle=41
    if p=='push' or p=='declinepush':pitch=4;angle=42
    if p=='mountain':angle=17;pitch=10
    if p=='inverted':angle=-21;pitch=19
    if p=='legup':angle=26
    if p=='seatcalf':angle=-31
    if i==65:angle=-44;pitch=8
    if i==90:angle=18;pitch=3
    if i==105:angle=10;pitch=24
    scene.angle=angle;scene.pitch=pitch
    sides={}
    for s in (-1,1):
        def q(x,y,z=0):return v(x,y,z*s)
        def pair(a,b):return q(*a),q(*b)
        K,A=pair((4,51,13),(0,9,15));toe=X
        E,W=S+q(1,-31,22),S+q(6,-62,23)
        if seated:
            K,A=pair((44,54,13),(45,9,14))
            E,W=pair((5,76,24),(31,65,21))
        if squat or p in ['lunge','step','dead','hinge']:
            if squat and end!=(p=='jump'):K,A=pair((17,50,17),(0,9,19))
            if p=='jump' and end:K,A=pair((4,69,13),(0,27,15));toe=v(1,-.42)
            if p=='lunge' and end:
                K,A=pair((44,53,12),(43,9,12)) if s==1 else pair((-16,12,12),(-58,17,12))
                if s<0:toe=v(.25,-1)
            if p=='step':
                if s>0:K,A=pair((35,83,12),(35,43,12))
                elif end:K,A=pair((15,89,12),(0,48,12))
            if p=='hinge' and end:K,A=pair((3,51,14),(-3,9,15))
            if p=='dead' and not end:K,A=pair((14,49,12),(-1,9,12))
            if p=='jump':E,W=S+q(14,-25,20),S+q(9,-6,-5)
            elif i==48:
                K,A=pick(pair((3,50,16),(15,15,16)),pair((-11,66,16),(15,15,16)))
                E,W=S+q(18,-22,24),S+q(11,5,21)
            elif p=='front':E,W=S+q(30,0,24),S+q(11,6,16)
            elif p=='goblet':E,W=S+q(12,-25,19),S+q(21,1,7)
            elif p in ('dead','hinge') and g=='b':
                W=pick(q(17,26,26),q(15,86,26)) if p=='dead' else pick(q(15,86,25),q(16,49,25))
                E=(W+S+q(0,0,18))*.5
            elif g in ['b','band']:E,W=S+q(-12,-21,37),S+q(-7,3,41)
            elif g=='x':E,W=S+q(30,0,18),S+q(60,0,14)
            elif g=='d':E,W=S+q(1,-31,28),S+q(3,-62,31)
        elif bent:
            E,W=S+q(1,-32,23),S+q(1,-64,25)
            if end:E,W=S+q(-26,14,24),S+q(-26,-17,24)
            if p=='rear' and end:E,W=S+q(-6,-3,49),S+q(-13,-12,78)
            if p=='kick':E,W=S+q(-29,-4,23),S+pick(q(-29,-35,23),q(-59,-11,23))
            if i in (7,35) and s<0:
                K,A=pair((0,52,15),(-41,52,15))
                E,W=pair((52,78,17),(55,49,17));toe=-Y
            if p=='supported':K,A=pair((-28,41,20),(-55,9,21))
        elif p=='backext':
            K,A=pair((-31,50,12),(-60,18,12));E,W=S+q(2,-26,20),S+q(9,-10,2)
        elif supine:
            K,A=pair((43,51,18),(48,9,25))
            if p=='floor':K,A=pair((33,42,13),(61,9,16))
            if p=='decline':
                K,A=pair((38,76,13),(53,36,14))
                rod(v(51,38,-22),v(51,38,22),6,rubber);rod(v(53,38),v(24,43),4)
            wide=22 if i==95 else 40
            E,W=S+q(19,-9,wide),S+q(19,22,wide)
            if end:E,W=S+q(0,30,(wide+18)/2),S+q(0,60,wide)
            if g=='d' and end:E,W=S+q(0,32,15),S+q(0,64,11)
            if p=='floor' and not end:E,W=S+q(18,-6,42),S+q(18,25,42)
            if 'fly' in p and not end:E,W=S+q(7,0,48),S+q(10,12,77)
            if p=='skull':E,W=S+q(0,32,19),S+pick(q(-28,19,19),q(0,64,19))
        elif push:
            K=H-43*v(np.cos(slope),np.sin(slope))+q(0,0,10)
            A=K-44*v(np.cos(slope),np.sin(slope))+q(0,0,10)
            toe=v(.5,-1)
            if p=='mountain' and s==pick(-1,1):K,A=pair((-22,35,13),(-59,14,13))
            width=46 if i==62 else 29
            W=q(3,5+lift,width)
            E=pick(q(-2,37+lift,(width+18)/2),q(-20,17+lift,width+11))
            if i==62 and not end:E[1]-=4
            if end and p!='mountain':E=q(-23,19+lift,width+12)
        elif p=='inverted':
            K,A=pick(pair((85,17,10),(128,8,10)),pair((81,29,10),(120,8,10)))
            E,W=pick(q(-5,65,24),q(15,54,32)),q(0,98,31);toe=Y
        elif p in ['bird','donkey','super']:
            K,A=pair((1,9,10),(-42,9,10));toe=-X
            E,W=pair((52,35,18),(53,5,18))
            if end and s==1:
                K,A=pair((-42,50,12),(-85,48,13)) if p=='bird' else pair((-42,55,12),(-44,98,12))
            if end and s<0 and p=='bird':E,W=S+q(31,2,18),S+q(63,4,19)
            if p=='super':
                K,A=pair((-43,12,10),(-86,10,11)) if not end else pair((-43,22,10),(-85,32,12))
                E,W=S+q(32,0,19),S+q(64,3,22)
        elif floor:
            K,A=pair((31,44,12),(57,9,14))
            E,W=S+q(2,9,46),S+q(-9,12,17)
            if p in ['bridge','thrust']:
                K,A=pair((33,51,14),(37,9,14))
                E,W=S+q(29,-5,23),H+q(4,11,29)
                if g=='x':E,W=q(-24,7,24),q(7,6,25)
                elif p=='thrust':E=(S+W)*.5+q(0,6,11)
            if p in ('reverse','bug','bike','tuck'):
                K,A=pair((0,56,11),(43,56,11))
                if end and p in ('reverse','tuck'):K,A=pair((-26,61,11),(14,76,11))
            if p=='reverse':E,W=pair((-23,7,23),(8,6,26))
            if p=='long':E,W=S+q(-31,0,17),S+q(-62,0,17)
            if p=='bug':
                E,W=S+q(0,32,17),S+q(0,64,16)
                if end and s==1:K,A=pair((42,24,11),(85,19,12))
                if end and s<0:E,W=S+q(-31,6,18),S+q(-63,10,18)
            if p=='bike' and end:
                K,A=pair((-18,52,10),(24,63,12)) if s<0 else pair((42,21,11),(85,19,12))
                if s>0:E,W=S+q(29,12,5),S+q(-1,18,8)
            if p=='twist':E,W=S+q(22,-6,16),S+v(48,0,pick(31,-31)+s*5)
        elif hang:
            width=18 if i==72 else 33
            W=q(9,220,width)
            E=pick(q(6,189,25),q(8,184,43))
            if p!='hang':
                E=q(6,189,25)
                if end:K,A=pair((43,106,11),(45,63,12)) if p=='knee' else pair((43,106,11),(86,102,12))
        elif p=='legpress':
            A=q(q_foot[0],q_foot[1],15)
            K=pick(q(5,102,13),q(31,90,13))
            E,W=pair((-38,63,23),(-9,54,23));toe=v(-.7,.7)
        elif p=='prone':
            K,A=pair((43,59,12),(85,56,12)) if not end else pair((43,59,12),(36,101,12))
            E,W=pair((-68,32,19),(-97,36,19));toe=-Y
        elif p=='kneel':
            K,A=pair((21,9,12),(-23,9,12));toe=-X
            E,W=S+pick(q(26,-15,17),q(-5,-28,17)),S+pick(q(17,9,12),q(14,-5,12))
        elif p in ('side','spread','cross','shoulder','military','shrug','abduct','adduct','abduction'):
            if p in ('side','spread','cross'):
                E,W=S+q(6,-30,23),S+q(10,-61,30)
                if end!=(p=='cross'):E,W=S+q(3,-2,49),S+q(13,-6,79)
                elif p!='side':E,W=S+q(30,-3,21),S+q(57,-6,6)
            if p in ('shoulder','military'):
                E,W=S+q(12,-5,47),S+q(13,26,47)
                if g=='b':E,W=S+q(22,-16,33),S+q(15,9,32)
                if end:E,W=S+q(3,31,24),S+q(3,62,32 if g=='b' else 16)
            if p=='shrug':E,W=S+q(4,-32,23),S+q(16 if g=='b' else 4,-62,26)
            if p in ('abduct','adduct'):
                if end==(p=='abduct'):K,A=pair((25,54,44),(33,11,45))
                E,W=pair((-9,76,25),(0,48,25))
            if p=='abduction':
                if s<0:E,W=pair((0,121,37),(0,97,60))
                elif end:K,A=pair((0,59,35),(0,24,60))
        elif p in ('curl','down','overhead','pull','row','chest','pallof','face','straight','seatabs','extend','ham','seatcalf','calf','raise','focus','tricep','seatedcurl'):
            if p=='curl':
                E,W=pair((3,114,21),(15,85,22))
                if end and not(i==88 and s<0):W=q(22,140,21)
            if p=='down':E,W=pair((4,115,19),(34,117,18)) if not end else pair((4,115,19),(16,86,19))
            if p=='overhead':E,W=pair((-2,176,15),(-25,155,6)) if not end else pair((-2,176,15),(2,207,6))
            if p=='pull':
                width=43 if i==5 else 16
                E,W=pick(q(8,134,30),q(5,81,35)),pick(q(15,163,width),q(20,108,width))
                if i==77 and s<0:E,W=pair((6,76,23),(32,64,17))
            if p in ('row','chest','pallof','face'):
                if p=='row' and g=='c':
                    K,A=pair((42,57,12),(81,40,13));toe=Y
                    rod(q(89,36,13),q(89,61,13),5,dark)
                    rod(q(89,31,13),q(89,1,13),2.4)
                if end==(p in ('chest','pallof')):E,W=S+q(31,0,21),S+q(62,0,25)
                else:E,W=S+q(-17,-21,32),S+q(14,-12,24)
                if p=='pallof':W[2]=s*4
                if p=='row':W[2]=s*(10 if g=='c' else 24)
                if p=='face' and end:E,W=S+q(4,0,49),S+q(19,15,27)
                if i==69:W+=Y*(23 if end else 14);E+=Y*12
            if p=='straight':E,W=pick(pair((30,155,25),(59,163,32)),pair((10,116,25),(17,85,32)))
            if p=='seatabs':E,W=S+q(25,-15,24),S+q(9,11,16)
            if p in ('extend','ham'):
                A=q(87,54,13) if end==(p=='extend') else q(39,11,13);toe=Y if A[1]>40 else X
                E,W=pair((-5,74,25),(4,45,24))
            if p=='seatcalf' and end:K,A=pair((44,61,14),(48,16,14));toe=v(1,-.38)
            if p=='calf':
                if end:K,A=pair((4,58,13),(0,16,15));toe=v(1,-.38)
                E,W=pair((8,122,26),(28,143,23))
                if end:E+=7*Y;W+=7*Y
                rod(W,W+v(-21,9),2.1,dark)
                rod(W+v(-21,9),S+Z*s*20,3,dark)
                rod(q(14,-2,4),q(14,-2,25),3.7,steel)
                if end:toe=v(1,-.45)
            if p=='raise' and end and s>0:E,W=pair((31,146,19),(62,146,19))
            if p in ('focus','tricep','seatedcurl'):
                E=q(23,84,17) if p!='seatedcurl' else q(-13,72,22)
                W=E+(q(11,28,17)-q(0,0,17) if end!=(p=='tricep') else q(27,-16))
                if p=='seatedcurl' and not end:W=E+q(5,-31)
                if i==89:
                    K,A=pair((35,53,35),(40,9,38))
                    if s<0:W=q(30,61,35)
        else:raise ValueError(p)
        sides[s]=(K,A,E,W,toe)
    hands=[sides[j][3] for j in [-1,1]]
    center=sum(hands)*.5
    if g in ('b','ez'):
        scene.bar(center,Z,False,g=='ez')
    if g=='d':
        if p=='overhead':scene.bar(center,Y,True)
        else:
            for j,w in zip([-1,1],hands):
                if i in (7,35,89) and j<0:continue
                axis=Z if p in ('curl','press','incline','shoulder','floor','decline','raise','focus','seatedcurl') and i!=9 else X
                if 'fly' in p:axis=X
                scene.bar(w,axis,True)
    if g=='k/d':
        ball(center-12*Y,10,dark)
        for t in [-8,8]:rod(center+t*Z,center+t*Z-Y*10,1.9,rim)
        rod(center-8*Z,center+8*Z,1.9,rim)
    if g=='band':
        if p=='cross':rod(v(-57,0),v(-57,154),3,dark)
        if p=='ham':rod(v(100,5,-18),v(100,5,18),4,dark)
        if p=='spread':rod(*hands,1.8,rim)
        else:
            for s in [-1,1]:
                W=sides[s][3];A=sides[s][1]
                if p=='ham':rod(A,v(100,5,12*s),1.5,rim)
                else:rod(W,v(-57,140) if p=='cross' else A-Y*6,1.5,rim)
    if g=='c':
        for t in ([-1,1] if p=='cross' else [1]):
            tower=v(94,0,-36)
            if p=='pull':tower=v(41,0,-48)
            if p in ('down','curl','kneel','straight'):tower=v(76,0,-23)
            if p=='row':tower=v(119,0,-12)
            if p=='curl':tower=v(65,0,0)
            if p=='pallof':tower=v(10,0,-102)
            if p=='overhead':tower=v(-66,0,-34)
            if p=='cross':tower=v(-35,0,t*106)
            h={'row':90,'curl':6,'overhead':8,'pallof':142}.get(p,189)
            pulley=tower+Y*h
            if p=='pull':pulley=v(16,190)
            rod(tower,tower+Y*max(h,55),3.8,dark)
            rod(tower+Y*h,pulley,2.4)
            for l in range(7):
                a=tower+Y*(7+5*l);rod(a-8*X,a+8*X,2.25,steel)
            rod(pulley-Z*2,pulley+Z*2,5,rim)
            point=center
            if i==77:point=hands[1]
            if p=='cross':point=sides[t][3]
            if i in [81,91,96,97,40]:
                point+=unit(pulley-center)*24
                for w in hands:rod(w,point,1.3,steel)
            elif p not in ('cross','pallof') and i!=77:rod(hands[0]-Z*6,hands[1]+Z*6,1.7,chrome)
            else:rod(point-Z*7,point+Z*7,1.6,chrome)
            rod(pulley,point,1.14,rim)
            ball(point,2.3,dark)
    if g=='m' and p not in ('legpress','squat'):
        for s in [-1,1]:
            K,A,E,W,toe=sides[s]
            pivot=v(42,54,27*s)
            if p in ['extend','ham','prone','seatabs']:
                contact=A+unit(K-A)*8
                rod(contact-Z*9,contact+Z*9,6,dark)
                rod(pivot,contact+Z*12*s,2.5,steel);ball(pivot,4,rim)
                rod(pivot,pivot-Y*53,2.8,dark)
            if p in ['abduct','adduct','seatcalf']:
                pt=K+Z*s*(8 if p=='abduct' else -6 if p=='adduct' else 0)
                if p=='seatcalf':pt+=Y*10
                rod(pt-Y*6,pt+Y*6,6,dark)
                rod(pt,v(17,20,10*s),2,steel)
            if p in ['row','chest','shoulder','focus','tricep']:
                x=82 if p=='row' else -27 if p in ('chest','shoulder') else 44
                pivot=v(x,74,s*33);rod(pivot,v(x,0,s*33),3,dark)
                rod(pivot,W+Z*s*9,2.2,steel);ball(pivot,4,rim)
                rod(W-Z*10,W+Z*10,2,rubber)
                rod(pivot,pivot+Z*s*9,9,dark);rod(pivot+Z*s*9,pivot+Z*s*10,5,rim)
    if p in ['pull','row'] and g=='c' and p=='pull':
        rod(v(31,67,-27),v(31,67,27),5,rubber)
        rod(v(31,67,-27),v(31,42,-27),2.5,dark)
    if p=='seatabs':
        for s in (-1,1):
            W=sides[s][3]
            rod(W+Z*s*6,v(-9,69,s*26),3,dark)
            rod(W-Z*6,W+Z*6,2,chrome)
    if floor and p not in ['thrust'] or p in ['push','bird','donkey','super','mountain','floor']:
        lo,hi=(-92,94) if floor else (-150,46) if push else (-103,130)
        if p=='long':lo=-139
        if p=='floor':lo=-94
        if p in ('bird','donkey'):lo,hi=-100,117
        for z in range(-39,40,3):rod(v(lo,-2,z),v(hi,-2,z),1.9,'#213649')
        for z in [-39,39]:rod(v(lo,-2,z),v(hi,-2,z),1.8,dark)
    person(scene,H,S,sides,row['targets'],head,rotation,p=='prone')
    return scene

def render(row):
    scenes=[pose(row,t) for t in [False,True]]
    bounds=[s.bounds() for s in scenes]
    limits=np.minimum(bounds[0][0],bounds[1][0]),np.maximum(bounds[0][1],bounds[1][1])
    img=Image.new('RGB',(1280,640))
    for j,s in enumerate(scenes):img.paste(s.paint(limits),(j*640,0))
    ImageDraw.Draw(img).line((640,38,640,602),fill='#344756',width=2)
    img=img.resize((900,450),Image.Resampling.LANCZOS)
    for quality in [86,80,74,68]:
        file='exercises/'+str(row['id'])+'.webp'
        img.save(file,quality=quality,method=5)
        if os.path.getsize(file)<30000:break
