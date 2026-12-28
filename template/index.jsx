import React from 'react'
import {AbsoluteFill, Composition, registerRoot, useCurrentFrame} from 'remotion'

// Технический лист для проверки шрифтов, хронометража и экспорта.
// Замените плановые карточки рисунками и действиями своей серии.
const starts = [0, 96, 240, 432]
const frames = 576
const fps = 24
const Slate = () => {
  const frame = useCurrentFrame()
  const plan = starts.filter(n => n <= frame).length
  return <AbsoluteFill style={{background:'#f8efd9',color:'#193f38',justifyContent:'center',alignItems:'center',fontFamily:'Georgia, serif'}}>
    <div style={{fontSize:66}}>Йәнһүрәт</div>
    <div style={{fontSize:46,marginTop:54}}>__SLUG__ · Проба</div>
    <div style={{fontSize:230,color:'#b54428'}}>S0{plan}</div>
    <div style={{fontSize:46}}>Ә Ғ Ҡ Ң Ө Ҙ Ү Һ Ҫ</div>
    <div style={{width:760,height:14,background:'#eed4a7',margin:'70px 0 24px'}}>
      <div style={{width:760*(frame+1)/frames,height:14,background:'#193f38'}}/>
    </div>
    <div style={{fontSize:44}}>{frame+1} / {frames}</div>
  </AbsoluteFill>
}
const Root = () => <Composition id="Episode" component={Slate} width={1080} height={1920} fps={fps} durationInFrames={frames}/>
registerRoot(Root)
