"""Segmented training mannequin. Muscles are layered on local limb frames."""
from studio import X,Y,Z,v,unit,steel,rubber
import numpy as np
base='#acc0ce'
skin='#cbd9e1'
light='#e1ecf4'
joint='#97aab7'
target='#ff694f'
cloth='#364d65'
def person(scene,hip,shoulder,sides,targets,head=None,rotation=0,prone=False):
    oval,part,rod,ball=scene.oval,scene.part,scene.rod,scene.ball
    up=unit(shoulder-hip)
    front=np.cross(up,Z)
    side=Z*np.cos(rotation)-front*np.sin(rotation)
    front=unit(np.cross(up,side))
    if prone: front=-front
    def tone(name,normal=skin):
        return target if name in targets else normal
    def trunk(h,x,z,w,d,r,c):
        oval(hip+up*h+front*x+side*z,side*w,front*d,up*r,c)
    length=np.linalg.norm(shoulder-hip)
    trunk(21,0,0,13,9.5,23,base)
    trunk(length-14,0,0,18,11,19,base)
    trunk(3,0,0,16,11,13,cloth)
    for s in [-1,1]:
        out=s*side
        sh=shoulder+18*out
        # Collar, pectorals, latissimus, scapula and lumbar columns.
        part(shoulder+up*6-front*4,sh-up*4,5,tone('traps'),.86,front)
        trunk(length-7,8.4,s*8.6,9.3,4.7,7.8,tone('chest',light))
        part(hip+up*18+out*8-front*4,sh-front*5,7,tone('lats'),.67,front)
        part(shoulder+up*3-front*8+out*2,hip+up*28-front*10+out*5,5,tone('middle back'),.72,front)
        trunk(length-9,-8,s*10,6,3.8,9,tone('middle back',base))
        trunk(21,-8.4,s*4,4,3.2,12,tone('lower back',skin))
        for j in range(4):
            trunk(length-18-5.5*j,10.1-.18*j,s*3.65,3.55,2.4,2.85,tone('abdominals'))
        trunk(23,6,s*10.4,4,2.8,11,tone('abdominals',base))
        trunk(2,-7,s*7.7,8.3,6,11,tone('glutes',cloth))
        trunk(6,-2,s*13.8,4.5,7,9,tone('abductors',tone('glutes',cloth)))
        knee,ankle,elbow,hand,toe=sides[s]
        socket=hip+Z*s*9
        # Knee-facing vector follows the front of the thigh even in deep flexion.
        thigh=unit(knee-socket)
        f=unit(np.cross(Z,thigh))
        if (up[0]<-.9 and front[1]<0 and socket[1]>40 and knee[0]>socket[0]):f=-f
        lateral=unit(np.cross(thigh,f))*s
        part(socket-thigh*6,knee+thigh*4,9.5,base,.93,lateral)
        mid=socket+(knee-socket)*.48
        part(socket-thigh*5,mid+thigh*2,11,cloth,.98,lateral)
        part(socket+thigh*5+f*6,knee+f*2,5.3,tone('quadriceps'),1.1,lateral)
        part(socket+thigh*7+lateral*6+f*2,knee+lateral*4+f*3,5.2,tone('quadriceps',base),.86,lateral)
        part(mid-lateral*5+f*3,knee-lateral*3+f*2,4.7,tone('quadriceps'),.88,lateral)
        part(socket-thigh*2-f*5,knee-f*3,6.1,tone('hamstrings',base),1.25,lateral)
        if 'hamstrings' in targets:part(socket+thigh*5-f*4+lateral*6,knee-f*2+lateral*3,5,target)
        part(socket-lateral*5,mid-lateral*8+thigh*8,5.4,tone('adductors',base))
        ball(knee,6.1,joint);ball(knee+f*3,4.6,skin)
        shin=unit(ankle-knee)
        forward=unit(np.cross(Z,shin))
        part(knee-shin*5,ankle+shin*5,5.8,base)
        part(knee+shin*2-forward*3,knee+shin*34-forward*5,5.7,tone('calves'),1.1)
        part(knee+forward*3,ankle+forward*2,3.8,skin)
        rod(ankle-shin*10,ankle,3.9,base)
        foot=unit(toe)
        bottom=unit(np.cross(Z,foot))
        heel=ankle-5*foot-5*bottom
        end=ankle+18*foot-5*bottom
        part(heel-foot*4,end+foot*3,5.4,rubber)
        part(ankle-foot*7,end,6.1,cloth)
        rod(heel-2*bottom,end-2*bottom,1.8,steel)
        # Upper arm flexors, extensors, deltoid cap, forearm and grip.
        arm=unit(elbow-sh); fore=unit(hand-elbow)
        flex=fore-arm*(arm@fore)
        if np.linalg.norm(flex)<.28:flex=front-arm*(arm@front)
        if np.linalg.norm(flex)<.15:flex=up
        flex=unit(flex)
        part(sh-arm*5,elbow+arm*4,6.2,base)
        part(sh+arm*4+3.6*flex,elbow+flex*2,4.8,tone('biceps'))
        part(sh-flex*4,elbow+arm*1.5-flex*2,5.3,tone('triceps',base))
        if 'triceps' in targets:part(sh+arm*6+out*4-flex*3,elbow+out*3-flex*2,4.2,target)
        part(sh-arm*6+out*1.6,sh+arm*15+out*2.7,7.4,tone('shoulders',skin))
        ball(elbow,4.9,joint)
        part(elbow-fore*4,hand+fore,4.9,skin)
        part(elbow-fore*2,elbow+fore*20,5.3,base)
        rod(hand-fore*11,hand,3.4,skin)
        part(hand-fore*6,hand+fore*6,4.5,light)
        ball(hand+front*2.7,2.7,skin)
    # Neck, skull, jaw, ears and facial planes.
    axis=unit(head if head is not None else up)
    face=unit(np.cross(axis,side))
    if prone: face=-face
    crown=shoulder+axis*19+face*2
    rod(shoulder-up*3,crown,5.7,base)
    oval(crown,side*8.3,face*9.5,axis*10.8,skin)
    oval(crown-axis*4+face*4,side*7.1,face*6,axis*8.2,skin)
    part(crown+face*9+axis*2,crown+face*11-axis*3.6,1.7,light)
    for s in [-1,1]:
        part(crown+side*s*8+axis*1,crown+side*s*8-axis*4,1.65,skin)
        part(crown+side*s*1.7+face*9.7,crown+side*s*6+face*7.4,1.1,base)
