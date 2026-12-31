import subprocess,glob,json,sys
from PIL import Image
# (fonte, inicio, duracao, blur_faixa)  fonte: "vNN" ou "iNN"
C=[("v01",4.0,3.0,0),("v43",62.0,3.0,1),("v36",2.0,3.5,1),("v36",41.0,2.6,1),("i22",0,3.0,0),("i04",0,2.4,0),
("v06",3.0,2.4,0),("v09",1.0,3.0,0),("v23",5.0,2.4,0),("i08",0,2.6,0),("i24",0,2.4,0),
("v34",44.7,2.6,1),("v45",13.5,2.6,1),("v45",27.0,2.4,1),("v39",2.0,3.0,0),("v05",15.5,2.4,0),("v29",1.0,2.4,0),("v30",2.5,2.4,0),
("v43",34.0,2.6,1),("i17",0,2.6,0),("v25",2.5,2.6,0),
("v42",3.0,3.0,0),("v42",47.5,3.5,1),("v13",2.0,2.4,0),("v14",18.5,2.4,0),("v46",114.0,2.6,1),("v08",5.0,2.6,0),("v10",0.5,2.4,0),
("v26",16.0,2.4,0),("v31",5.0,2.6,0),("v32",9.0,2.4,0),("v45",110.0,2.6,1),("v34",154.0,2.6,1),("v39",13.0,3.0,0),("v12",3.0,2.4,0),
("v34",3.0,2.6,1),("v41",3.0,2.6,0),("v38",5.0,2.6,1),("v48",10.0,2.6,2),("v50",60.0,2.6,2),("v50",2.0,2.4,2),("v51",8.0,2.6,1),("v52",4.0,3.0,1),("v44",0.5,2.6,0),("i07",0,2.4,0),("i11",0,2.4,0),("i16",0,2.4,0),("i13",0,2.4,0),("i15",0,2.6,0),
("i18",0,2.4,0),("i19",0,2.4,0),("i10",0,2.4,0),("i12",0,2.4,0),("i14",0,2.4,0),
("v49",3.0,2.6,1),("v49",16.0,2.4,1),("v16",10.0,2.4,0),("v17",5.0,2.4,0),("v26",2.0,2.4,0),
("v23",36.0,2.4,0),("v27",86.0,3.5,0),("v27",98.0,2.6,0),("i23",0,2.6,0),("i05",0,3.0,0),("i20",0,3.5,0)]
CROP={"i16":(0,0,1170,1300),"i20":(0,0,1170,1260),"i06":(0,0,1170,720),"i08":(0,0,1170,1000),"i12":(0,0,1170,1270),"i18":(0,0,1170,1370),"i19":(0,0,1170,1370),"i22":(0,0,1170,1230),"i14":(0,0,1002,1260)}
T=0.4
tot=sum(d for _,_,d,_ in C)
print("cenas",len(C),"soma",tot)
cenas=[]
for k,(v,t,d,b) in enumerate(C,1):
    o=f"c{k:02d}.mp4"; D=d+T; N=int(round(D*30))
    if v[0]=="i":
        src=f"img/{v}.jpg"
        im=Image.open(src)
        if v in CROP: im=im.crop(CROP[v])
        im.save(f"/tmp/claude-0/s/740200254057/scratchpad/{v}.png"); src=f"/tmp/claude-0/s/740200254057/scratchpad/{v}.png"
        w,h=im.size
        z=f"zoompan=z='1+0.12*on/{N}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={N}:fps=30"
        if h/w>1.5:
            vf=f"scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,{z}:s=1080x1920,format=yuv420p"
        else:
            fh=int(1080*h/w)//2*2; y=max(0,(1500-fh)//2)
            vf=(f"split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40:2,eq=brightness=-0.15[bg];"
                f"[b]scale=4320:{fh*4}:flags=lanczos,{z}:s=1080x{fh}[fg];[bg]fps=30,loop={N}:1:0[bgl];[bgl][fg]overlay=0:{y}:shortest=1,format=yuv420p")
        subprocess.run(["ffmpeg","-v","error","-y","-loop","1","-i",src,"-filter_complex" if "split" in vf else "-vf",vf,"-frames:v",str(N),"-an","-c:v","libx264","-crf","16","-preset","veryfast",o],check=True)
    else:
        src=glob.glob(f"v/{v}.*")[0]
        tr=subprocess.run(["ffprobe","-v","error","-select_streams","v:0","-show_entries","stream=color_transfer","-of","csv=p=0",src],capture_output=True,text=True).stdout.strip()
        tm="zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv," if ("arib" in tr or "2084" in tr) else ""
        vf=tm+"scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,fps=30,format=yuv420p"
        if b==2: vf=tm+"fps=30,split[a][c];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40:2,eq=brightness=-0.15[bg];[c]scale=1080:-2:flags=lanczos[fg];[bg][fg]overlay=0:(1500-h)/2,format=yuv420p"
        if b==1: vf+=",split[m][n];[n]crop=1080:380:0:1330,gblur=sigma=25[bl];[m][bl]overlay=0:1330"
        subprocess.run(["ffmpeg","-v","error","-y","-ss",str(t),"-t",f"{D:.2f}","-i",src,"-filter_complex",vf,"-frames:v",str(N),"-an","-c:v","libx264","-crf","16","-preset","veryfast",o],check=True)
    cenas.append({"arquivo":o,"inicio":0,"fim":round(D,2),"volume":0,"zoom":"nenhum"})
json.dump(cenas,open("/tmp/claude-0/s/740200254057/scratchpad/cenas.json","w"))
