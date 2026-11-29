<?php
/**
 * 用户中心：个人信息修改 / 用户管理（新增、编辑、删除）/ 权限配置（角色管理）
 * 依赖 dashboard.js 的弹窗、Tab、分页组件
 */
?>
<div class="full-panel">
  <div class="table-toolbar">
    <div class="table-tabs">
      <button class="tt active" data-utab="profile">个人信息</button>
      <button class="tt" data-utab="users">用户管理</button>
      <button class="tt" data-utab="roles">权限配置</button>
    </div>
    <div class="table-actions" id="userTabActions"></div>
  </div>

  <!-- ===== Tab1 个人信息 ===== -->
  <div class="utab-pane" id="utabProfile" style="padding:24px 28px">
    <div class="site-form">
      <div class="form-item">
        <label>登录账号</label>
        <input type="text" id="pfUsername" disabled>
      </div>
      <div class="form-item">
        <label>姓名</label>
        <input type="text" id="pfRealname" placeholder="请输入姓名">
      </div>
      <div class="form-item">
        <label>联系电话</label>
        <input type="text" id="pfPhone" placeholder="请输入联系电话">
      </div>
      <div class="form-item">
        <label>邮箱</label>
        <input type="text" id="pfEmail" placeholder="请输入邮箱">
      </div>
      <div class="form-sep">修改密码（不修改请留空）</div>
      <div class="form-item">
        <label>原密码</label>
        <input type="password" id="pfOldPwd" placeholder="请输入原密码">
      </div>
      <div class="form-item">
        <label>新密码</label>
        <input type="password" id="pfNewPwd" placeholder="不少于 6 位">
      </div>
      <div class="form-item">
        <label>确认新密码</label>
        <input type="password" id="pfNewPwd2" placeholder="再次输入新密码">
      </div>
      <div class="form-item">
        <label></label>
        <button class="btn btn-orange" id="pfSaveBtn">保 存</button>
      </div>
    </div>
  </div>

  <!-- ===== Tab2 用户管理 ===== -->
  <div class="utab-pane" id="utabUsers" style="display:none">
    <table class="data-table" id="userTable">
      <thead>
      <tr>
        <th>序号</th><th>登录账号</th><th>姓名</th><th>联系电话</th>
        <th>邮箱</th><th>角色</th><th>状态</th><th>创建时间</th><th>操作</th>
      </tr>
      </thead>
      <tbody id="userTableBody">
      <tr><td colspan="9" class="empty">加载中...</td></tr>
      </tbody>
    </table>
    <div class="pagination" id="userPagination"></div>
  </div>

  <!-- ===== Tab3 权限配置（角色管理） ===== -->
  <div class="utab-pane" id="utabRoles" style="display:none">
    <table class="data-table" id="roleTable">
      <thead>
      <tr>
        <th>序号</th><th>角色名称</th><th>权限标识</th><th>备注</th><th>绑定用户数</th><th>操作</th>
      </tr>
      </thead>
      <tbody id="roleTableBody">
      <tr><td colspan="6" class="empty">加载中...</td></tr>
      </tbody>
    </table>
  </div>
</div>

<!-- ===== 用户新增/编辑弹窗 ===== -->
<div class="modal-mask" id="userModal">
  <div class="modal">
    <div class="modal-head">
      <h3 id="userModalTitle">新增用户</h3>
      <span class="modal-close" data-close="userModal">×</span>
    </div>
    <div class="modal-body">
      <div class="form-item">
        <label>登录账号</label>
        <input type="text" id="umUsername" placeholder="请输入登录账号">
      </div>
      <div class="form-item">
        <label>登录密码</label>
        <input type="password" id="umPassword" placeholder="不少于 6 位（编辑时留空则不修改）">
      </div>
      <div class="form-item">
        <label>姓名</label>
        <input type="text" id="umRealname" placeholder="请输入姓名">
      </div>
      <div class="form-item">
        <label>联系电话</label>
        <input type="text" id="umPhone" placeholder="请输入联系电话">
      </div>
      <div class="form-item">
        <label>邮箱</label>
        <input type="text" id="umEmail" placeholder="请输入邮箱">
      </div>
      <div class="form-item">
        <label>角色</label>
        <select id="umRole"></select>
      </div>
      <div class="form-item">
        <label>状态</label>
        <select id="umStatus">
          <option value="1">正常</option>
          <option value="0">禁用</option>
        </select>
      </div>
    </div>
    <div class="modal-foot">
      <button class="btn" data-close="userModal">取消</button>
      <button class="btn btn-orange" id="userModalSave">保存</button>
    </div>
  </div>
</div>

<!-- ===== 角色新增/编辑弹窗（权限配置） ===== -->
<div class="modal-mask" id="roleModal">
  <div class="modal">
    <div class="modal-head">
      <h3 id="roleModalTitle">新增角色</h3>
      <span class="modal-close" data-close="roleModal">×</span>
    </div>
    <div class="modal-body">
      <div class="form-item">
        <label>角色名称</label>
        <input type="text" id="rmName" placeholder="请输入角色名称">
      </div>
      <div class="form-item">
        <label>备注</label>
        <input type="text" id="rmRemark" placeholder="请输入备注">
      </div>
      <div class="form-item">
        <label>模块权限</label>
        <div class="perm-list" id="rmPerms"></div>
      </div>
    </div>
    <div class="modal-foot">
      <button class="btn" data-close="roleModal">取消</button>
      <button class="btn btn-orange" id="roleModalSave">保存</button>
    </div>
  </div>
</div>
