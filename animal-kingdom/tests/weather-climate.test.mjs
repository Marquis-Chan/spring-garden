import test from 'node:test';
import assert from 'node:assert/strict';
import {createWeatherClimate,snowStyle,weatherReleaseInside} from '../src/weather-climate.js';

test('雨雪从眼前的混合值掉头，同一选择不会重播或累积成冬季',()=>{
 const climate=createWeatherClimate(),s=climate.state;
 assert.equal(climate.select('rain'),true);climate.step(.6);
 const previous=s.rain;assert.ok(previous>0&&previous<1);
 climate.select('snow');assert.equal(s.rain,previous);climate.step(.6);
 assert.ok(s.rain<previous&&s.snow>0&&s.rain+s.snow<=1);
 climate.step(600);assert.equal(s.snow,1);assert.equal(climate.select('snow'),false);
 assert.equal(s.revision,2);climate.select('clear');climate.step(.2,true);
 assert.deepEqual([s.snow,s.rain],[0,0]);assert.equal(climate.select('winter'),false);
});

test('地面场景都能下雪，海底只看水面',()=>{
 for(const view of ['savanna','river','rainforest'])assert.equal(snowStyle(view),'ground');
 assert.equal(snowStyle('ocean'),'surface');
 for(const view of ['pond','grove','orchard','asia','ice','bamboo','ranch','coast','eucalyptus'])assert.equal(snowStyle(view),'ground');
});

test('在边缘外八像素的空隙松手可选原键，隔壁的按钮保持独立',()=>{
 const r={left:10,right:58,top:8,bottom:56};
 assert.ok(weatherReleaseInside(r,64,27));assert.ok(weatherReleaseInside(r,10,0));
 assert.ok(!weatherReleaseInside(r,64,27,true));assert.ok(!weatherReleaseInside(r,67,50));
 assert.ok(!weatherReleaseInside(r,4,2));
});
