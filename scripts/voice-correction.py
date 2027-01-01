"""Run from repo root with .venv/omni/Scripts/python.exe. Keep candidate weights local."""
import sys, hashlib, json
from pathlib import Path
import os
os.environ.update(HF_HUB_OFFLINE="1",TOKENIZERS_PARALLELISM="false")
root=Path(__file__).resolve().parents[1]
lab=root/"out/omnivoice-lab"
src=lab/"ba05"
sys.path.append(str(lab/"venv/Lib/site-packages"))
os.environ["PATH"]=str(root/"episodes/01-almagastar/node_modules/@ffmpeg-installer/win32-x64")+os.pathsep+os.environ["PATH"]
import torch, soundfile as sf
from safetensors.torch import load_file
from omnivoice import OmniVoice
from peft import PeftModel

def digest(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()

def read(f):
    return json.loads(f.read_text("utf8"))

if len(sys.argv) not in (4,5):
    sys.exit("Usage: voice-correction.py reading-vNN.wav.json stanza sha256 [role.wav]")
report,number,expected=sys.argv[1:4]
report=Path(report).resolve()
info=read(report)
ep=report.parent
i=int(number)
row=info["timeline"][i-1]
assert 1<=i<=len(info["timeline"]) and row["stanza"]==i and digest(ep/row["file"])==expected==row["sha256"]
assert digest(report.with_suffix(""))==info["sha256"]
text=(ep/"poem.txt").read_text("utf8").strip().split("\n\n")[i-1].replace("\n"," ")
folder=lab/"corrections"/expected
assert not folder.exists(), "Duplicate correction"
adapter=src/"epoch2"
parent=digest(adapter/"adapter_model.safetensors")
assert parent==read(root/"narrator/fast.json")["lab"]["adapter_sha256"]
torch.set_num_threads(3)
torch.manual_seed(715)
model=OmniVoice.from_pretrained(str(root/"silero/omni-model"),device_map="cpu",dtype=torch.float32).eval()
wrap=PeftModel.from_pretrained(model,str(adapter),is_trainable=True).eval()
params=[p for p in wrap.parameters() if p.requires_grad]
assert len(params)==6 and sum(p.numel() for p in params)==32768
audio,sr=sf.read(ep/row["file"],dtype="float32")
assert sr==24000 and audio.ndim==1
codec=model.audio_tokenizer
h=codec.config.hop_length
with torch.no_grad():
    target=codec.encode(torch.from_numpy(audio[:len(audio)//h*h])[None,None]).audio_codes[0].long()
ref=read(root/"narrator/default.json")
voice=load_file(src/"ref.safetensors")["voice"]
if len(sys.argv)==5:
    sample=Path(sys.argv[4])
    assert digest(sample)!=expected
    wav,rate=sf.read(sample,dtype="float32")
    ref={"ref_text":sample.with_suffix(".txt").read_text("utf-8-sig").strip(),"sha256":digest(sample)}
    assert ref["ref_text"] and wav.ndim==1
    with torch.no_grad():
        voice=model.create_voice_clone_prompt(ref_audio=(torch.from_numpy(wav)[None,:],rate),ref_text=ref["ref_text"]).ref_audio_tokens
last=model.llm.layers[27]

def loss(x):
    z=last(x["hidden"],attention_mask=x["mask"],position_embeddings=(x["cos"],x["sin"]),position_ids=x["pos"],use_cache=False)
    y=model.audio_heads(model.llm.norm(z)).view(1,-1,8,1025).permute(0,3,2,1)
    t=x["target"]
    values=torch.nn.functional.cross_entropy(y,t,reduction="none",ignore_index=-100)
    means=values.sum((0,2))/(t!=-100).sum((0,2)).clamp_min(1)
    return (means*torch.tensor(model.normalized_audio_codebook_weights)).sum()

@torch.no_grad()
def capture(seed):
    n=target.shape[-1]
    d=model._prepare_inference_inputs(text,n,ref["ref_text"],voice,"ba",None,True)
    ids=d["input_ids"]
    labels=torch.full_like(ids,-100)
    masked=torch.rand(target.shape,generator=torch.Generator().manual_seed(seed))<.55
    ids[0,:,-n:][~masked]=target[~masked]
    labels[0,:,-n:][masked]=target[masked]
    length=ids.size(-1)
    attn=torch.ones(1,1,length,length,dtype=torch.bool)
    x={}
    def hook(module,args,kw):
        cos,sin=kw["position_embeddings"]
        x.update(hidden=args[0],mask=kw["attention_mask"],pos=kw["position_ids"],cos=cos,sin=sin,target=labels)
    handle=last.register_forward_pre_hook(hook,with_kwargs=True)
    full=model(**d,labels=labels,attention_mask=attn).loss
    handle.remove()
    if x["mask"] is None: x["mask"]=attn
    assert abs(float(loss(x)-full))<1e-5
    return x

metrics=read(src/"metrics.json")
@torch.no_grad()
def evaluate(split):
    vals=[float(loss(load_file(src/("hidden-"+str(r[0])+".safetensors")))) for r in metrics[split]["details"]]
    return sum(vals)/len(vals)
example=capture(715)
probe=capture(716)
@torch.no_grad()
def measure():
    return dict(train=float(loss(example)),other_mask=float(loss(probe)),dev=evaluate("dev"),test=evaluate("test"))
before=measure()
print(before,flush=True)
assert abs(before["dev"]-metrics["dev"]["post"])<.0001
opt=torch.optim.AdamW(params,lr=.00005,weight_decay=0)
orig=[p.detach().clone() for p in params]
for _ in range(3):
    opt.zero_grad(set_to_none=True)
    loss(example).backward()
    torch.nn.utils.clip_grad_norm_(params,1,error_if_nonfinite=True)
    opt.step()
after=measure()
delta=[float((p.detach()-v).norm()) for p,v in zip(params,orig)]
assert all(x>0 for x in delta)
folder.mkdir(parents=True)
wrap.save_pretrained(folder,safe_serialization=True,save_embedding_layers=False)
result=dict(parent=parent,take=expected,reading=info["sha256"],stanza=i,steps=3,delta=delta,before=before,after=after,candidate=digest(folder/"adapter_model.safetensors"),status="candidate only")
result["reference"]=ref["sha256"]
(folder/"report.json").write_text(json.dumps(result,indent=2),"utf8")
print(result)
