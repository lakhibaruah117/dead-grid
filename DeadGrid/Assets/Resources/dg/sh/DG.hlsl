#ifndef DG_INC
#define DG_INC
// Light, air and snow shared by everything in the picture
float4 _DGSky, _DGMid, _DGGround, _DGFog; float _DGDens, _DGLit, _DGSnow;
float DGh(float2 p) { p = frac(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return frac(p.x * p.y); }
float DGn(float2 p) { float2 i = floor(p), f = frac(p); f = f * f * (3 - 2 * f); return lerp(lerp(DGh(i), DGh(i + float2(1, 0)), f.x), lerp(DGh(i + float2(0, 1)), DGh(i + 1), f.x), f.y); }
half3 DGAmb(half3 n) { half3 u = n.y > 0 ? lerp(_DGMid.rgb, _DGSky.rgb, n.y) : lerp(_DGMid.rgb, _DGGround.rgb, -n.y); return u; }
half3 DGAir(half3 c, float3 pos) { float d = distance(pos, _WorldSpaceCameraPos) * _DGDens; return lerp(_DGFog.rgb, c, exp(-d * d)); }
half4 DGShade(float3 pos, float4 cs, half3 n, half3 alb, half rough, half metal, half3 emi)
{
    InputData d = (InputData)0; d.positionWS = pos; d.positionCS = cs; d.normalWS = n; d.viewDirectionWS = GetWorldSpaceNormalizeViewDir(pos);
#if defined(_MAIN_LIGHT_SHADOWS) || defined(_MAIN_LIGHT_SHADOWS_CASCADE)
    d.shadowCoord = TransformWorldToShadowCoord(pos);
#endif
    d.bakedGI = DGAmb(n); d.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(cs); d.shadowMask = half4(1, 1, 1, 1);
    SurfaceData s = (SurfaceData)0; s.albedo = alb; s.metallic = metal; s.smoothness = 1 - rough; s.occlusion = 1; s.emission = emi; s.alpha = 1; s.normalTS = half3(0, 0, 1);
    half4 c = UniversalFragmentPBR(d, s); c.rgb = DGAir(c.rgb, pos); return half4(c.rgb, 1);
}
half3 DGBump(float3 pos, half3 n, float2 uv, half2 t)
{
    float3 a = ddx(pos), b = ddy(pos); float2 p = ddx(uv), q = ddy(uv); float3 c = cross(b, n), e = cross(n, a); float3 T = c * p.x + e * q.x, B = c * p.y + e * q.y;
    float m = max(dot(T, T), dot(B, B)); if (m < 1e-14) return n; float k = rsqrt(m); return normalize(T * k * t.x + B * k * t.y + n * sqrt(saturate(1 - dot(t, t))));
}
#endif
